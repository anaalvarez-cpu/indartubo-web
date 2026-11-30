# Envío de leads por mail (Google Apps Script)

Cada vez que alguien completa el formulario de la web:

1. Se guarda una fila en una planilla de Google (respaldo: ningún lead se pierde).
2. Llega un mail a **ventas@indartubo.com.ar** con todos los datos. Si la persona dejó su
   mail, al tocar "Responder" se le contesta directo a ella.
3. La web muestra el "¡Gracias!" y dispara la conversión **solo si el mail salió bien**.
   Si algo falla, muestra un mensaje de error y no borra lo que escribió la persona.

Tiempo estimado: 10 minutos. Se hace una sola vez.

## Antes de empezar

Usá una **cuenta de Google de Leadaki que no sea personal** (por ejemplo una cuenta
compartida del equipo). Los mails a ventas@ salen desde esa cuenta y la planilla queda
guardada en su Drive. Si mañana esa cuenta se da de baja, el formulario deja de funcionar.

## Paso 1: crear la planilla

1. Entrá a Google Sheets con esa cuenta y creá una planilla nueva.
2. Ponele de nombre **Leads web Indartubo**.

## Paso 2: pegar el script

1. En la planilla: menú **Extensiones > Apps Script**. Se abre el editor.
2. Borrá todo lo que aparece en el archivo `Código.gs`.
3. Abrí el archivo `Codigo.gs` de esta carpeta, copiá todo y pegalo ahí.
4. Guardá (ícono del disquete o Ctrl + S).

## Paso 3: hacer una prueba y dar los permisos

1. Arriba, en el desplegable de funciones, elegí **probarEnvio** y tocá **Ejecutar**.
2. Google pide permisos ("Revisar permisos"). Elegí la cuenta y aceptá. Si aparece
   "Google no verificó esta app", tocá **Configuración avanzada > Ir a … (no seguro)**:
   es normal en scripts propios.
3. Revisá que:
   - en la planilla apareció la hoja **Leads** con una fila "PRUEBA", y
   - llegó un mail de prueba a ventas@indartubo.com.ar (avisale a quien lo lee).

## Paso 4: publicarlo

1. Arriba a la derecha: **Implementar > Nueva implementación**.
2. En el engranaje de "Seleccionar tipo", elegí **Aplicación web**.
3. Completá:
   - Descripción: `Formulario web`
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
4. Tocá **Implementar** y copiá la **URL de la aplicación web** (termina en `/exec`).
5. Pasame esa URL. Va en `form_endpoint` de `fuente/config.json`, y después hay que
   correr `python construir.py`.

Para verificar: si abrís esa URL en el navegador, dice "Formulario de Indartubo: activo."

## Si más adelante hay que cambiar el script

Por ejemplo, para mandar los leads a otro mail (se cambia `MAIL_DESTINO`, arriba de todo):
editá, guardá y después **Implementar > Administrar implementaciones > lápiz > Versión:
Nueva versión > Implementar**. Así la URL sigue siendo la misma y no hay que tocar la web.

## Límites

- Una cuenta de Google Workspace puede mandar hasta 1.500 mails por día con este método
  (una cuenta gmail.com común, 100). Sobra para el volumen de Indartubo.
- La planilla es el respaldo: si un día un mail no llega, el lead está ahí (columna
  "Mail enviado" dice "Sí" o el error).
