# Cuaderno de fuerza

App web para registrar el entrenamiento de fuerza en el gimnasio. Sin instalación ni dependencias: abre `index.html`.

## Qué hace

- **Entrenar**: serie en curso con botones grandes, dibujo de los discos por lado, RIR opcional, calentamiento automático, cronómetro de descanso y aviso de récords.
- **Peso del día** (doble progresión):
  - completas todas las series con el máximo de repeticiones, o te sobran 4 o más en todas: sube el peso;
  - dos días seguidos por debajo del mínimo: baja un 10 %;
  - en otro caso: mismo peso y una repetición más.
- **Rutinas**: cuatro programas editables, rutinas propias y ejercicios propios.
- **Historial**: ver, editar y borrar entrenos.
- **Progreso**: 1RM estimado (Epley), récords, cargas por repeticiones y series semanales por músculo.
- **Ajustes**: barra, discos disponibles, peso corporal, copia de seguridad JSON y exportación CSV.

## Dónde se guardan los datos

- Abierta como archivo o en un hosting: solo en ese navegador. Descarga copias desde Ajustes.
- Publicada como artifact en claude.ai: en la zona privada de cada usuario y sincronizada entre dispositivos, con copia local.

## Archivos

| Archivo | Contenido |
|---|---|
| `datos.js` | Ejercicios y programas (lo más fácil de personalizar) |
| `logica.js` | Cálculos de entrenamiento |
| `guardado.js` | Guardado local y sincronización |
| `app.js`, `estilo.css`, `index.html` | Interfaz |

Pruebas de los cálculos: `node --test` dentro de esta carpeta.
