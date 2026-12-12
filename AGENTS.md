# Guía para agentes

## Definición

Usa lo que se indica en la guía principal de desarrollo [React Developer](.github/instructions/react-developer.instructions.md)

## Versionado

- **Patch** (`1.3.x`): correcciones y cambios pequeños. Súbela en cada cambio de este tipo.
- **Minor** (`1.x.0`): funcionalidad nueva o cambios grandes.
- **Major** (`x.0.0`): solo la decide el propietario del proyecto.

Al subir la versión, actualiza `package.json` (y `package-lock.json`) y añade la entrada correspondiente a **Novedades** en `README.md`.

## Tipos

- Las props de componente (`*Props`) se definen en el propio archivo del componente y no se exportan, salvo que otro módulo necesite ese contrato.
- Los tipos de dominio, DTOs, estados compartidos y contratos que cruzan módulos o capas viven en `src/features/<feature>/types/index.ts`; los globales, en `src/types/`.
- Los contratos específicos de un componente, hook o servicio que dependen de su implementación pueden quedarse junto al módulo (por ejemplo, un `Handle` de `forwardRef` o tipos de una API externa).
- No declares tipos nuevos en servicios/componentes si el contrato se usa fuera de ese módulo; muévelos a `types/`.
- Usa `interface` para formas de objeto y `type` para uniones, intersecciones, mapped/conditional y alias derivados (`ReturnType`).

## Comentarios

- No añadas comentarios salvo que sean imprescindibles.
- Solo se permiten comentarios para límites, cuotas, tiempos/frecuencias, workarounds o restricciones de seguridad que no se puedan expresar con claridad en el código.
- No uses comentarios narrativos, JSDoc descriptivo ni comentarios que repitan lo que ya dice el código.

## Errores

- No dejes `catch` vacíos: si el error no se muestra al usuario, regístralo con `console.warn`.
