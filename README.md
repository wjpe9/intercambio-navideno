# Intercambio Navideño — by wjpe

Aplicación web creada por **wjpe**, diseñada para celulares y computadoras para organizar sorteos de intercambio navideño de forma rápida, privada y sin registros complicados.

## ¿Cómo funciona?

1. **Crea el intercambio**
   - El organizador ingresa el nombre del evento, presupuesto sugerido, fecha, lugar, visibilidad de los deseos y la lista de participantes (mínimo 3 personas).
   - El sistema realiza el sorteo evitando que alguien se saque a sí mismo y genera un único enlace para compartir en WhatsApp.

2. **Acceso con PIN secreto personal**
   - Cada participante abre el enlace del grupo, selecciona su nombre y **crea su propio PIN de 4 dígitos** en su primer ingreso (ni el organizador puede verlo ni conocer los emparejamientos).
   - Si alguien olvida su PIN, el organizador puede restablecerlo desde su panel sin alterar el sorteo ni revelar a quién le tocó.

3. **Lista obligatoria de 3 deseos**
   - Antes de descubrir a quién le tocó regalar, cada participante debe escribir **3 opciones de regalo**.
   - Al guardar sus deseos, se revela su amigo secreto junto con las 3 opciones de regalo de esa persona.
   - Al volver a entrar con su nombre y PIN, podrá consultar siempre los deseos actualizados de quien le tocó o editar los suyos.

4. **Privacidad configurable**
   - **Privado (por defecto):** Solo quien te sacó en el sorteo puede ver tus 3 deseos.
   - **Visible para todo el grupo:** Opción activable por el organizador para mostrar un mural grupal con las ideas de todos.

## Tecnologías

- React + TypeScript + Vite
- Tailwind CSS
- Firebase Firestore (persistencia en la nube en tiempo real)

## Uso en local

```bash
npm install --legacy-peer-deps
npm run dev
```

## Compilación y publicación

```bash
npm run build
```

La carpeta `dist/` resultante es estática y compatible tanto con dominio raíz como con subcarpetas (por ejemplo, GitHub Pages).
