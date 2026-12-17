# Simulador Boeing 787-8 Dreamliner (Python + JSBSim + Web/GLB)

Base da **Fase 1 (*Cold & Dark* + Cabine Interativa + Carregador `.glb`)** integrada ao repositório [FGMEMBERS/787-8](https://github.com/FGMEMBERS/787-8).

## Estrutura do Projeto

```text
simulador-787/
├── aircraft/               # Coloque aqui a pasta `787-8/` do GitHub (com 787-8.xml e Engines/)
├── backend/
│   ├── main.py             # Servidor FastAPI + WebSocket (20 Hz)
│   ├── fdm_jsbsim.py       # Ponte com o JSBSim (fallback automático se ainda não houver XML)
│   ├── requirements.txt
│   └── systems/
│       └── aircraft_state.py  # Elétrica 235V, APU, Combustível, Hidráulica 5000 PSI, Trent 1000
└── frontend/
    ├── assets/             # Coloque aqui o seu arquivo `787-8.glb`
    └── index.html          # Cabine interativa + Visualizador 3D Three.js (.glb)
```

## Como rodar no seu computador

1. **Coloque seus arquivos:**
   - Copie o seu modelo 3D `.glb` para `frontend/assets/787-8.glb` *(ou arraste direto para a janela do navegador!)*.
   - (Opcional para ativar a física real do JSBSim) Copie a pasta `787-8` baixada do GitHub para `aircraft/787-8/`.

2. **Instale as dependências Python:**
   ```bash
   cd simulador-787/backend
   pip install -r requirements.txt
   ```

3. **Inicie o servidor:**
   ```bash
   uvicorn main:app --reload --port 8000
   ```

4. **Abra no navegador:** `http://localhost:8000`

## Sequência de Partida a Frio (*Cold & Dark* — 787-8)
1. **BATTERY** → `ON`
2. **EXT PWR** → `ON` ou **APU** → `START` (aguarde RPM chegar em 100%)
3. **FUEL PUMPS** (`L` e `R`) → `ON`
4. **HYD ELEC PUMPS** (`L`, `C`, `R`) → `ON` (pressuriza 5000 PSI)
5. **ENG L START** → `START` e **ENG 1 FUEL** → `RUN` (quando N2 passar de 20%, o Trent 1000 estabiliza em ~21.5% N1)
6. Repita para **ENG R**
7. Ligue **BEACON**, remova **CHOCKS**, ajuste **FLAPS 5** e solte o **PARKING BRAKE**.
