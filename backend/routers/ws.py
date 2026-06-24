from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import asyncio
import json

router = APIRouter()

active_connections: dict[str, WebSocket] = {}

@router.websocket("/ws/{run_id}")
async def websocket_endpoint(websocket: WebSocket, run_id: str):
    await websocket.accept()
    active_connections[run_id] = websocket
    try:
        while True:
            # Keep-alive loop
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        if run_id in active_connections:
            del active_connections[run_id]

async def broadcast_log(run_id: str, event: dict):
    if ws := active_connections.get(run_id):
        try:
            await ws.send_json(event)
        except Exception:
            # Connection might have closed
            if run_id in active_connections:
                del active_connections[run_id]
