"""FastAPI + WebSocket server for the Boeing 787-8 Dreamliner Simulator (Phase 1)."""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from fdm_jsbsim import JSBSimBridge
from systems.aircraft_state import Boeing787Systems

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"
ASSETS_DIR = FRONTEND_DIR / "assets"
AIRCRAFT_DIR = BASE_DIR / "aircraft"

aircraft = Boeing787Systems()
fdm_bridge = JSBSimBridge(AIRCRAFT_DIR)
connected_clients: set[WebSocket] = set()


async def simulation_loop() -> None:
    dt = 0.05  # 20 Hz telemetry broadcast (smooth for gauges & WebSocket)
    while True:
        fdm_bridge.step(aircraft, dt)
        if connected_clients:
            payload = {
                "type": "state",
                "data": aircraft.to_dict(),
                "fdm_status": fdm_bridge.status_message,
            }
            dead: list[WebSocket] = []
            for ws in list(connected_clients):
                try:
                    await ws.send_json(payload)
                except Exception:
                    dead.append(ws)
            for ws in dead:
                connected_clients.discard(ws)
        await asyncio.sleep(dt)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    task = asyncio.create_task(simulation_loop())
    try:
        yield
    finally:
        task.cancel()


app = FastAPI(title="Boeing 787-8 Dreamliner Simulator", lifespan=lifespan)

if ASSETS_DIR.exists():
    app.mount("/assets", StaticFiles(directory=str(ASSETS_DIR)), name="assets")


@app.get("/")
async def index() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/b787_mesh_map.js")
async def mesh_map_js() -> FileResponse:
    return FileResponse(FRONTEND_DIR / "b787_mesh_map.js", media_type="application/javascript")


@app.get("/api/state")
async def get_state() -> dict[str, Any]:
    glb_files = sorted(p.name for p in ASSETS_DIR.glob("*.glb")) if ASSETS_DIR.exists() else []
    return {
        "state": aircraft.to_dict(),
        "fdm_status": fdm_bridge.status_message,
        "glb_files": glb_files,
    }


@app.post("/api/command")
async def post_command(body: dict[str, Any]) -> dict[str, Any]:
    cmd = str(body.get("cmd", ""))
    payload = body.get("payload") or {}
    aircraft.handle_command(cmd, payload)
    return {"ok": True, "state": aircraft.to_dict()}


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket) -> None:
    await ws.accept()
    connected_clients.add(ws)
    try:
        await ws.send_json(
            {
                "type": "state",
                "data": aircraft.to_dict(),
                "fdm_status": fdm_bridge.status_message,
            }
        )
        while True:
            msg = await ws.receive_json()
            if isinstance(msg, dict) and "cmd" in msg:
                aircraft.handle_command(str(msg["cmd"]), msg.get("payload") or {})
    except WebSocketDisconnect:
        connected_clients.discard(ws)
    except Exception:
        connected_clients.discard(ws)
