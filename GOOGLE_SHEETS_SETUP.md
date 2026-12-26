# Configuración de Google Sheets — Mining Camp Management

> **Importante:** Los nombres de las pestañas deben ser exactamente como se indica (respetando mayúsculas). El Apps Script las crea automáticamente si no existen, pero es recomendable crearlas antes con los nombres correctos.

---

## Resumen de pestañas

| Pestaña | Descripción |
|---|---|
| `Campamentos` | Campamentos / hoteles mineros |
| `Pabellones` | Pabellones dentro de cada campamento |
| `Cuartos` | Habitaciones dentro de cada pabellón |
| `Camas` | Camas individuales dentro de cada cuarto |
| `Huespedes` | Trabajadores registrados |
| `Asignaciones` | Historial de check-in / check-out |
| `Usuarios` | Cuentas de acceso a la app |
| `LogAuditoria` | Registro de auditoría de acciones |
| `Mantenimiento` | Tickets de mantenimiento |

---

## Detalle de columnas por pestaña

### 1. `Campamentos`
| Columna | Tipo | Descripción | Ejemplo |
|---|---|---|---|
| `id` | Texto | ID único | `camp-001` |
| `nombre` | Texto | Nombre del campamento | `Campamento Norte` |
| `ubicacion` | Texto | Ubicación geográfica | `Antofagasta, Chile` |
| `estado` | Texto | Estado del campamento | `activo` |
| `codigo` | Texto | Código corto | `CN` |

---

### 2. `Pabellones`
| Columna | Tipo | Descripción | Ejemplo |
|---|---|---|---|
| `id` | Texto | ID único | `pab-001` |
| `idHotel` | Texto | ID del campamento al que pertenece | `camp-001` |
| `nombre` | Texto | Nombre del pabellón | `Pabellón T01` |
| `codigo` | Texto | Código corto (prefijo de camas) | `T01` |
| `nPisos` | Número | Cantidad de pisos | `3` |

---

### 3. `Cuartos`
| Columna | Tipo | Descripción | Ejemplo |
|---|---|---|---|
| `id` | Texto | ID único | `cto-001` |
| `idPabellon` | Texto | ID del pabellón | `pab-001` |
| `idHotel` | Texto | ID del campamento | `camp-001` |
| `piso` | Número | Número de piso | `1` |
| `numero` | Número | Número de cuarto | `101` |
| `habitacionNum` | Texto | Número de habitación para mostrar | `101` |
| `estado` | Texto | `libre` · `ocupado` · `limpieza` · `mantenimiento` · `reservado` | `libre` |

---

### 4. `Camas`
| Columna | Tipo | Descripción | Ejemplo |
|---|---|---|---|
| `id` | Texto | ID único | `cama-001` |
| `codigo` | Texto | Código legible de la cama | `T01-101-A-INF` |
| `idCuarto` | Texto | ID del cuarto | `cto-001` |
| `camarote` | Texto | Letra de guardia (A / B / C) | `A` |
| `nivel` | Texto | `INF` (inferior) o `SUP` (superior) | `INF` |
| `estado` | Texto | `libre` · `ocupada` · `reservada` · `limpieza` · `mantenimiento` | `libre` |
| `idHuespedActual` | Texto | ID del trabajador asignado (vacío si libre) | `hues-042` |

> **Formato del código de cama:** `{CodigoPabellon}-{NumHab}-{Guardia}-{Nivel}`
> Ejemplo: `T01-101-A-INF` = Pabellón T01, habitación 101, guardia A, cama inferior.

---

### 5. `Huespedes`
| Columna | Tipo | Descripción | Ejemplo |
|---|---|---|---|
| `id` | Texto | ID único | `hues-001` |
| `nombre` | Texto | Nombre completo | `Juan Pérez González` |
| `rut` | Texto | RUT / DNI | `12.345.678-9` |
| `empresa` | Texto | Empresa contratista | `Minera El Cobre S.A.` |
| `cargo` | Texto | Cargo o puesto | `Operador de maquinaria` |
| `area` | Texto | Área de trabajo | `Operaciones` |
| `turno` | Texto | Turno asignado | `A` |
| `sexo` | Texto | `M` o `F` | `M` |
| `hc` | Texto | Número de HC interno | `HC-2024-001` |
| `telefono` | Texto | Teléfono de contacto | `+56 9 1234 5678` |
| `observaciones` | Texto | Notas adicionales | `Requiere cama baja` |
| `activo` | Booleano | Si está activo en el sistema | `TRUE` |

---

### 6. `Asignaciones`
| Columna | Tipo | Descripción | Ejemplo |
|---|---|---|---|
| `id` | Texto | ID único | `asig-001` |
| `idHuesped` | Texto | ID del trabajador | `hues-001` |
| `idCama` | Texto | ID de la cama | `cama-001` |
| `fechaLlegada` | Texto | Fecha de check-in (ISO) | `2026-05-20` |
| `fechaSalidaEstimada` | Texto | Fecha estimada de salida (ISO) | `2026-06-05` |
| `fechaSalidaReal` | Texto | Fecha real de check-out (vacío si activa) | `2026-06-03` |
| `estado` | Texto | `activa` o `cerrada` | `activa` |

---

### 7. `Usuarios`
| Columna | Tipo | Descripción | Ejemplo |
|---|---|---|---|
| `id` | Texto | ID único | `usr-001` |
| `dni` | Texto | DNI / RUT (se usa para iniciar sesión) | `12345678` |
| `nombre` | Texto | Nombre completo | `Admin Sistema` |
| `rol` | Texto | `admin` o `operador` | `admin` |
| `activo` | Booleano | Si puede ingresar a la app | `TRUE` |
| `password` | Texto | Contraseña en texto plano | `admin123` |

> **Roles disponibles:**
> - `admin` — puede leer, escribir y administrar usuarios
> - `operador` — puede leer y escribir, sin acceso a configuración

---

### 8. `LogAuditoria`
| Columna | Tipo | Descripción | Ejemplo |
|---|---|---|---|
| `id` | Texto | ID único | `log-001` |
| `timestamp` | Texto | Fecha y hora ISO 8601 | `2026-05-24T10:30:00.000Z` |
| `usuario` | Texto | DNI del usuario que realizó la acción | `12345678` |
| `accion` | Texto | Código de acción | `CHECK_IN` |
| `entidad` | Texto | Entidad afectada | `Asignaciones` |
| `idAfectado` | Texto | ID del registro afectado | `asig-001` |
| `valorAnterior` | Texto | JSON del estado anterior (puede estar vacío) | `{}` |
| `valorNuevo` | Texto | JSON con los datos nuevos | `{"huesped":"Juan Pérez","cama":"T01-101-A-INF"}` |

> **Acciones registradas:** `CHECK_IN` · `CHECK_OUT` · `CREAR_HUESPED` · `EDITAR_HUESPED` · `ELIMINAR_HUESPED` · `CREAR_TICKET` · `EDITAR_TICKET` · `LOGIN` · `LOGOUT` · `CAMBIAR_ESTADO_CAMA`

---

### 9. `Mantenimiento`
| Columna | Tipo | Descripción | Ejemplo |
|---|---|---|---|
| `id` | Texto | ID único | `mant-001` |
| `idCuarto` | Texto | ID del cuarto en mantenimiento | `cto-001` |
| `descripcion` | Texto | Descripción del problema | `Fuga en baño` |
| `prioridad` | Texto | `alta` · `media` · `baja` | `alta` |
| `estado` | Texto | `abierto` · `en_proceso` · `cerrado` | `abierto` |
| `fecha` | Texto | Fecha de creación (ISO) | `2026-05-24` |

---

## Notas importantes

- **La fila 1 de cada pestaña son los encabezados.** El Apps Script los crea automáticamente con formato azul oscuro si no existen. Los datos empiezan desde la fila 2.
- **Los valores booleanos** (`activo`) deben ser `TRUE` o `FALSE` (sin comillas).
- **Las fechas** deben estar en formato `YYYY-MM-DD` (ej. `2026-05-24`).
- **Los campos JSON** (`valorAnterior`, `valorNuevo`) son texto, el Apps Script los convierte automáticamente.
- **`idHuespedActual`** en Camas debe quedar vacío (no `null` ni `0`) cuando la cama está libre.
- Si usas **"Inicializar con datos de prueba"** desde la app → Configuración → Google Sheets, el script escribe todos los datos automáticamente. No necesitas crear nada manualmente.
