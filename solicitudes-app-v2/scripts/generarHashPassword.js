import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password) {
  console.log("Uso: npm run generar-hash -- tu-contraseña");
  process.exit(1);
}

const hash = await bcrypt.hash(password, 10);
console.log("\nCopia esta línea dentro de tu .env:\n");
console.log(`ADMIN_PASSWORD_HASH=${hash}\n`);
