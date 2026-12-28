---
name: design-qa
description: Revisa una pantalla de la tienda o del panel de administración antes de darla por terminada. Encuentra botones y enlaces que no hacen nada, textos sin terminar, estados que faltan (carga, vacío, error, enviando), poco contraste, foco invisible, controles muy pequeños y desbordes en móvil, medidos en el navegador real. Úsala después de crear o cambiar una página, un formulario o estilos, o cuando pidan «revisa la pantalla», «¿está lista?» o «¿se ve bien en celular?».
---

# Revisión de pantallas

Las pantallas se suelen revisar con datos, en un monitor grande y cuando todo sale bien. Esta revisión cubre lo demás.

**Revisa la construcción, no el gusto.** La identidad visual de Irregular Mirror (colores, tipografías y formas definidos en
`src/index.css`) no es un defecto ni se cambia aquí.

Complementa [accesibilidad](../../instructions/accessibility.instructions.md), que dice cómo construir la interfaz.

## 1. Código

```bash
node .github/skills/design-qa/scripts/revisar-codigo.mjs                        # src/presentation, src/main y src/index.css
node .github/skills/design-qa/scripts/revisar-codigo.mjs src/presentation/pages/admin    # solo lo que cambió
```

| Hallazgo | Gravedad | Qué hacer |
|---|---|---|
| `CONTROL_INERTE`, `ENLACE_MUERTO` | Bloquea | Conectar la acción o quitar el control |
| `TEXTO_PENDIENTE` | Bloquea | Escribir el texto definitivo |
| `FOCO_QUITADO` | Bloquea | Dejar el foco visible, p. ej. `focus-visible:ring-2` |
| `BOTON_SIN_ACCION` | Revisar | Confirmar que el `<form>` está en el componente que lo contiene |
| `DATO_DE_EJEMPLO`, `COLOR_FUERA_DEL_TEMA` | Aviso | Confirmar que es intencional |

Para permitir un caso, en la misma línea o en la anterior: `{/* design-qa: permitir BOTON_SIN_ACCION (el form está en
ProductFormDialog) */}`. Sin motivo no se acepta.

## 2. Estados

Recorre cada parte de la pantalla y confirma, leyendo el código o viéndola, que existen sus estados. **Lo que no se comprobó, falta.**

| Parte | Estados (en negrita, los que bloquean) | Con qué se hace aquí |
|---|---|---|
| Lista o tabla | **carga**, **vacío**, **error**, con datos, textos largos | `isLoading` e `isError` de React Query; `ui/skeleton` |
| Formulario | **foco**, **error de validación**, **enviando**, guardado, **error del servidor** | `errorMessage()`; toasts de `sonner`; botón desactivado mientras envía |
| Acción suelta | **foco**, desactivada, **en curso**, **falla**, confirmación | `useMutation`; `DeleteConfirmDialog` |
| Página | **320 px**, escritorio, sin sesión | paso 3; `AdminRoute` |

- **Vacío:** diga por qué y qué hacer. «Sin resultados para este filtro» no es lo mismo que «Aún no hay productos».
- **Error:** qué pasó y qué hacer. Lo que el usuario escribió se conserva.
- **Desactivado:** explique al lado por qué.
- **Textos largos:** pruebe con un nombre de cuatro palabras, $ 1.234.567.890 y una tabla con cientos de filas.

## 3. Navegador

Con la API (`npm --prefix api run dev`) y el frontend (`npm run dev`) corriendo:

```bash
node .github/skills/design-qa/scripts/revisar-pantalla.mjs /catalogo
node --env-file=.env.pruebas .github/skills/design-qa/scripts/revisar-pantalla.mjs /admin/pedidos --ingresar
```

Abre la página a 320 y 1280 px, la recorre con la tecla Tab y mide. Solo entra a `localhost`, puerto 5173 (`--puerto` para otro).

- **Trate los datos que se ven como reales:** la API local puede estar conectada a la base de producción. El script bloquea
  todo lo que no sea lectura, enmascara los textos y no guarda archivos. No agregue capturas con datos de clientes al
  repositorio.
- **`--ingresar`** inicia sesión en `/admin/login` con `PRUEBAS_USUARIO` y `PRUEBAS_CONTRASENA` de `.env.pruebas` (archivo
  ignorado por Git). La API tiene un solo administrador: úselo solo si la persona lo autorizó.

| Bloquea | Criterio WCAG 2.2 |
|---|---|
| `CONTRASTE` | 1.4.3: 4,5:1, o 3:1 en texto grande |
| `FOCO_INVISIBLE`, `FOCO_TAPADO` | 2.4.7 y 2.4.11 |
| `DESPLAZAMIENTO_HORIZONTAL` a 320 px | 1.4.10. Una tabla ancha se desplaza dentro de su contenedor, no con la página |
| `SIN_NOMBRE` | 4.1.2 |
| `CONTROL_PEQUENO` | 2.5.8: 24×24 px, o separado de los demás |

Se revisan a mano `SIN_TECLADO`, `TEXTO_CORTADO`, `CONTRASTE_SIN_MEDIR` y `FOCO_SIN_COMPROBAR`: **sin comprobar no es aprobado**.

Una excepción va en `.github/skills/design-qa/excepciones.json`, con `ruta`, `id` (el selector que muestra el script), `clave` y
`motivo`. Sin motivo no se acepta.

El script ve la pantalla como carga. Para medir un error, un vacío o un panel abierto, hay que llevarla a ese estado y revisarla
aparte, o decir que no se midió.

## 4. Informe

1. Qué bloquea, con archivo o selector, y qué se corrigió.
2. Estados que faltan.
3. Excepciones aceptadas y su motivo.
4. Lo que no se comprobó: lector de pantalla, otros navegadores, estados que no se abrieron.

Corrige solo lo de la pantalla en la que se trabaja; lo demás, menciónalo. La pantalla está lista cuando nada bloquea. Esto no
certifica la accesibilidad: faltan las pruebas con lector de pantalla y con personas.

---

_Adaptada de `design-qa`, del repositorio [alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills), commit
`40b19f3`. Licencia MIT, © Alireza Rezvani: ver `LICENSE`. Cambios: scripts en Node sin dependencias, textos en español, colores
de Tailwind 4, datos enmascarados y sin reglas de estilo visual. Ajustada a las rutas y al stack de Irregular Mirror._
