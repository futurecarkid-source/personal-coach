# MediaPipe Tasks Vision (vendorizado, uso 100 % local)

Para que la estimación de pose funcione sin internet y sin enviar video a ningún servidor.

| Archivo | Origen | Tamaño |
|---|---|---|
| `vision_bundle.mjs` | npm `@mediapipe/tasks-vision` 1.4.0 (`vision_bundle.mjs`) **con 1 parche, ver abajo** | 156 420 B |
| `wasm/vision_wasm_internal.js` | mismo paquete, `wasm/` | 336 883 B |
| `wasm/vision_wasm_internal.wasm` | mismo paquete, `wasm/` | 14 754 812 B |
| `pose_landmarker_lite.task` | https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task | 5 777 746 B |
| `LICENSE` | licencia del paquete | 12 331 B |

Total de `vendor/mediapipe/`: 21 038 192 B (~20,1 MiB), de los cuales 14,75 MB son el wasm (el SW debe cachearlo bajo demanda, no en el `install`).

No se incluyen: `vision_wasm_nosimd_internal.*` (no existe en 1.4.0; el wasm requiere SIMD, presente en navegadores desde ~2021), `vision_wasm_module_internal.*` (variante para workers de módulo; no se usa), `*.map`, `.cjs`, `vision.d.ts`.

## Licencia
Apache License 2.0 (Google LLC / The MediaPipe Authors). Texto completo en `LICENSE`. El modelo `pose_landmarker_lite` también se distribuye por Google bajo Apache-2.0 (ver https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker). El paquete npm trae además un `NOTICE` de 1,3 MB con licencias de terceros; no se copió aquí, consúltalo en el paquete npm si redistribuyes.

## Parche local (privacidad)
El bundle original envía telemetría de uso a `https://odml.pa.googleapis.com/v1/log` (clase logger, método `flush`). Se desactivó para que la app no haga NINGUNA petición externa:

```
- flush(t,e){if(this.error)e?.("net-send-failed");else if(0===this.i.length)t?.();else{...send(...)}}
+ flush(t,e){if(this.i=[],!0)t?.();else if(this.error)e?.("net-send-failed");else if(0===this.i.length)t?.();else{...send(...)}}
```

Al actualizar la versión hay que reaplicar este parche. `node test/pose_smoke.mjs` falla si detecta cualquier petición fuera de 127.0.0.1.

## Uso
Solo desde `app/pose.js` (`import()` dinámico; carga wasm y modelo desde esta carpeta).

## SHA-256
```
931f8d5f35f7f988dc9c4c956c03ca7f24adda41a6f45a38fe4914db6c165242 vision_bundle.mjs
6923fb81cd329cc178bf6431810b075a5318ed82d4727ed0c14b99b4657159bb wasm/vision_wasm_internal.js
f576c8eb51efd419e700b13c5802cfb9df1d150e1ada442a73eb1194bb2683e3 wasm/vision_wasm_internal.wasm
59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a pose_landmarker_lite.task
```
