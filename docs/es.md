# MVG (Munich)

Próximas salidas del transporte de Múnich (MVG): metro, tranvía, bus

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **MVG (Munich)** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración**. Escriba el nombre o nombres de estación en **Estaciones**, separados por `;` (p. ej. `Marienplatz; Sendlinger Tor`), y elija si quiere un tipo de transporte, un filtro de destino y el retraso a partir del cual salta una alerta. Pulse **Probar la conexión con MVG** para comprobarlo. El servicio es público: sin cuenta ni clave de API. Solo cubre Múnich (Alemania) y requiere acceso a Internet (nube).

## Uso

Lance un **escaneo**: cada estación se convierte en un dispositivo con tres valores: minutos hasta la próxima salida, su retraso, y la línea y destino. Añádalos a sus paneles y escenas. Los datos se actualizan cada minuto por defecto.

## Escenas y paneles

- **Disparadores**: _Salida retrasada_ (retraso de al menos los minutos configurados) y _Salida cancelada_, cada uno una vez por salida. Filtre por estación, tipo de transporte o línea; la escena recibe estación, destino, retraso y minutos.
- **Acción**: _Obtener la próxima salida_ lee en directo la próxima salida de una estación (la primera configurada si está vacío), opcionalmente de una línea o destino, y devuelve `found`, `station`, `line`, `destination`, `minutes` y `delay_minutes`.
- **Widget**: _Próximas salidas_ lista las próximas salidas de la primera estación con retrasos y cancelaciones, y un botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-mvg-munich/issues).
