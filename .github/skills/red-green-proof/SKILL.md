---
name: red-green-proof
description: Demuestra que un error existe y que quedó corregido. Comprueba la causa, escribe una prueba que FALLA con el código actual, aplica el arreglo, la ve pasar y luego deshace el arreglo para confirmar que vuelve a fallar. Úsala al corregir cualquier error, investigar un incidente, revisar si una prueba de regresión sirve de algo, o cuando pidan «agrega pruebas que detecten el error», «demuestra el error» o «¿esa prueba sirve?». Sin argumentos toma el error de la conversación.
---

# Rojo, verde, rojo

Un error no está corregido porque las pruebas pasen. Está corregido cuando una prueba **falla sin el arreglo y pasa con él**, y
viste las dos cosas.

Complementa [pruebas](../../instructions/testing.instructions.md), que dice qué probar y cómo escribirlo.

## Elegir el error

- **Con argumento**, ese es el error.
- **Sin argumento**, tómalo de la conversación, en este orden: un error identificado sin corregir; un arreglo aplicado sin
  prueba que haya fallado; una prueba que nadie vio fallar; algo que quedó como «pendiente».
- Dilo en una línea y empieza. Pregunta solo si hay dos igual de importantes.
- Si son varios, uno a la vez: cada uno necesita su propio rojo.

## El ciclo

No te saltes el paso 1 ni el 4.

### 1. Comprueba la causa

Antes de escribir la prueba, di qué tienes:

- **Comprobado:** leí el valor, ejecuté el código o vi el registro.
- **Deducido:** encaja con lo que se ve, pero no lo confirmé.
- **Desconocido:** falta información. Di cuál la resolvería.

En este proyecto:

- **¿Será deliberado?** Revisa los pendientes del README, `migration/` y `git log -S '<línea exacta>'`. Si es una regla de
  negocio, pregunta antes de cambiarla.
- **Trata los datos de `.env` como reales.** No escribas en Supabase, Wompi ni el correo para comprobar; usa dobles de prueba.
- **La API se prueba compilada:** las pruebas cargan `api/dist/`, así que compila antes de correr una sola.

### 2. Escribe la prueba y mírala fallar

```bash
npx vitest run src/domain/mi-regla.test.ts                                      # frontend
(cd api && npm run build && node --import tsx --test test/mi-regla.test.ts)     # API
```

- Debe fallar con el código **tal como está**, por el motivo esperado. Un error de importación o de tipos no cuenta.
- Guarda la línea del fallo: es la evidencia.
- Comprueba lo que le importa al usuario (cuántas cuotas quedaron, qué saldo, qué mensaje), no que se llamó a una función.

Patrones que ya existen:

| Caso | Ejemplo |
|---|---|
| Ruta de la API con repositorio simulado | `api/test/catalog-routes.test.ts` |
| Pedidos, pagos y webhooks | `api/test/orders.test.ts`, `api/test/payments.test.ts` |
| Forma de las respuestas de error | `api/test/error-response.test.ts` |
| Pantalla y formularios | `src/presentation/pages/Checkout.test.tsx` |
| Llamadas HTTP del frontend | `src/infrastructure/http/client.test.ts` |

### 3. Corrige

El menor cambio que haga pasar la prueba. Corre el **mismo** comando, sin tocar lo que la prueba exige.

### 4. Deshaz el arreglo y confirma el rojo

Hazlo en una copia, para no arriesgar los cambios sin guardar. No uses `git stash` ni `git restore` aquí: pueden llevarse
trabajo ajeno.

```bash
copia=$(mktemp -d)
cp -r src index.html package.json tsconfig.json vite.config.js "$copia"/
mkdir "$copia/api"
cp -r api/src api/test api/package.json api/tsconfig*.json "$copia/api"/
ln -s "$PWD/node_modules" "$copia/node_modules"
ln -s "$PWD/api/node_modules" "$copia/api/node_modules"
# Deshaz SOLO el arreglo dentro de "$copia" y corre allí la misma prueba (aquí DEBE fallar):
(cd "$copia" && npx vitest run src/domain/mi-regla.test.ts)
(cd "$copia/api" && npm run build && node --import tsx --test test/mi-regla.test.ts)
rm -rf "$copia"
```

La copia no lleva archivos `.env`, así que no puede tocar la base.

**Si sigue en verde, la prueba no sirve.** Reescríbela y repite. Suele pasar por dos motivos:

- **Recorre un camino vecino.** Todas las importaciones de prueba usaban la misma fecha y no detectaban que reimportar con otra
  fecha duplicaba los pagos.
- **El fallo simulado no es el real.** Un registro inexistente devuelve `null`; un fallo de la base lanza una excepción.

Si el arreglo tiene varias partes, deshazlas una por una: cada una debe hacer fallar alguna prueba.

### 5. Corre todo

```bash
npm run typecheck && npm test && npm run build && npm run lint
npm --prefix api run typecheck && npm --prefix api test
```

El lint tiene errores anteriores: compara con los de antes del cambio. Si se rompe otra prueba, es un hallazgo: quizá guarda una decisión. No la cambies sin entenderla.

## Si no se puede lograr un rojo directo

| Opción | Cuándo | Condición |
|---|---|---|
| **Extraer y probar** | La regla está mezclada con la base o la pantalla | La preferida: función pura en `domain/` |
| **Prueba estructural** | No se puede ejecutar, pero la regla se ve en el código o el HTML | Decirlo en el encabezado |
| **Base desechable** | Funciones y permisos SQL | Postgres en un contenedor con `--network none` y datos inventados. Nunca producción |
| **Caracterización** | Se documenta lo que hace hoy, sin corregirlo | No llamarla prueba de regresión |

Lo que depende del navegador (foco, reinicio de formularios) se comprueba en el navegador, y se dice que no quedó automatizado.

## Informe

1. El error y su causa: comprobada, deducida o desconocida.
2. El fallo antes del arreglo, con la línea real.
3. El verde, y el rojo al deshacerlo.
4. El resultado de la suite completa y lo que no se pudo comprobar.

Si es un fallo de seguridad sin publicar, el detalle va en la conversación, no en commits ni documentos.

---

_Adaptada de `red-green-proof`, creada por RooAGI, del repositorio
[alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills), commit `40b19f3`. Licencia MIT: ver `LICENSE`._
