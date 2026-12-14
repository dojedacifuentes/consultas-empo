# Ventanilla de EMPO · dashboard

Muestra cómo va el curso según el formulario que los participantes responden al comenzar el taller: cómo van con las
tareas, en qué piden ayuda (con la respuesta de EMPO, sacada del contenido del curso), qué les ha gustado y qué piden
mejorar. Sitio estático: HTML, CSS y JavaScript, sin compilación. Identidad de Empoderatech.

## Cómo se actualiza

1. La tarea programada «Ventanilla de EMPO» lee la planilla del formulario, responde con el contenido del curso, hace
   revisar las respuestas por una segunda IA y escribe `datos.json`.
2. La tarea ejecuta `python validar.py`: revisa `datos.json` y escribe `datos.js`, que es lo que lee la página. Si hay
   errores no cambia nada. Los datos quedan con la revisión de una persona pendiente.
3. Una persona abre `index.html`, revisa y, si está bien, ejecuta `python publicar.py`: marca los datos como revisados
   y los sube al sitio. La tarea nunca publica.

La página abierta mira `datos.js` cada 20 segundos y se actualiza sola.

## Dos vistas

- **Para proyectar** (la que abre): cómo va el grupo y la ayuda respondida.
- **Equipo** (`#equipo`): agrega lo que queda para el equipo, lo apartado, lo que gustó y lo que piden mejorar.

El cambio de vista solo oculta: quien tenga el enlace puede ver las dos. Las respuestas son anónimas; el formulario no
pide nombre.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html`, `css/dashboard.css`, `js/dashboard.js` | La página. |
| `datos.json` | Lo que escribe la tarea. |
| `datos.js` | Lo que lee la página. Lo escribe `validar.py`; no se edita a mano. |
| `validar.py` | Revisa los datos y arma `datos.js`. Con `--aprobar` los marca como revisados por una persona. |
| `publicar.py` | Pregunta, aprueba y sube los datos al sitio. |
| `fonts/`, `img/` | Letras, logo y EMPO, los mismos de las clases. |

Vista local: abrir `index.html`, o la configuración `consultas-empo` (puerto 3118).
