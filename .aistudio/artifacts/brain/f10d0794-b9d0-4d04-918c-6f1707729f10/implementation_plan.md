# Intercambio Navideño — Plan Resumido

Aplicación **web** (funciona directo en navegador de **celular y computadora**) para organizar sorteos navideños sin comprar dominio ni hosting, con enlace grupal, PIN privado elegido por cada participante y 3 deseos obligatorios.

---

> [!IMPORTANT]
> **Puntos clave ajustados con tus comentarios:**
> 1. **Web para celular y PC**: Se abre directo desde cualquier navegador (Safari, Chrome, PC) con una URL pública, sin instalar nada y con guardado en la nube (**Firebase Firestore**).
> 2. **El PIN solo lo sabe cada participante**: El organizador **no** ve ni asigna los PINs. La primera vez que cada persona entra y elige su nombre, **crea su propio PIN de 4 dígitos**.
> 3. **¿Qué pasa si alguien pierde su PIN?**: El organizador tiene en su panel un botón **"Restablecer PIN"** para esa persona (borra su bloqueo para que ponga un PIN nuevo, **sin alterar el sorteo ni revelar a quién le tocó**).
> 4. **Consultar deseos al entrar de nuevo**: Cada vez que vuelvas a entrar con tu nombre y PIN, ves a quién te tocó y **sus 3 deseos actualizados** (y también puedes editar los tuyos).

---

## 1. Flujo en 2 pasos

1. **Organizador**
   - Crea el intercambio con: nombre, presupuesto sugerido, fecha, lugar, privacidad de deseos (*Solo quien te sacó* por defecto, o *Visible para todos*) y lista de participantes (mínimo 3).
   - Comparte **un solo enlace del grupo** por WhatsApp.
   - En su panel ve quién ya registró su PIN y sus 3 deseos (sin spoilers del sorteo) y puede **restablecer el PIN** de alguien si lo olvida.

2. **Participante (en celular o web)**
   - Abre el enlace del grupo y selecciona su nombre.
   - **Primera vez**: Crea su propio PIN de 4 dígitos -> escribe obligatoriamente sus **3 opciones de regalo** -> desbloquea y ve **a quién le tocó** + los 3 deseos de esa persona (si aún no los sube, aparecen en cuanto los registre).
   - **Próximas veces**: Entra con su nombre y PIN para volver a ver a quién le tocó, revisar **los 3 deseos de esa persona** o actualizar los suyos.

---

## 2. Diseño Visual (1 + 2 combinados)

- **Estilo**: Navideño cálido y festivo (fondo crema pergamino `#FAF6F0`, verde pino `#163A2B`, rojo navideño `#A62626` y detalles dorados `#C6922C` con nieve sutil).
- **Usabilidad**: Botones grandes para celular, teclado numérico para el PIN y diseño amplio y cómodo en pantalla de computadora.

---

## 3. Cómo se guarda todo en la nube

```
┌───────────────────────────┐       ┌──────────────────────────────────┐
│   Web App (Móvil y PC)    │       │    Base en la Nube (Firestore)   │
│                           │       │                                  │
│ • Crear sorteo + enlace   │──────▶│ • Datos del evento y privacidad  │
│ • Panel (estado + reset)  │       │ • Participantes + hash de su PIN │
│ • Crear PIN ─▶ 3 deseos   │◀──────│ • Asignación secreta (sin listar)│
│   ─▶ Ver amigo y deseos   │       │ • Listas de 3 deseos en vivo     │
└───────────────────────────┘       └──────────────────────────────────┘
```
