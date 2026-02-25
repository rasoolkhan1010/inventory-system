require("dotenv").config();
const bcrypt = require("bcrypt");
const pool = require("./config/db");

async function seedUsers() {
  try {
    const users = [
      {
        name: "Market Manager 1",
        email: "manager1@example.com",
        password: "manager123",
        role: "market_manager",
        market_id: 1,
      },
    ];

    for (let user of users) {
      const hashedPassword = await bcrypt.hash(user.password, 10);

      await pool.query(
        `
        INSERT INTO users (name, email, password, role, market_id)
        VALUES ($1, $2, $3, $4, $5)
        `,
        [user.name, user.email, hashedPassword, user.role, user.market_id],
      );

      console.log(`Inserted user: ${user.email}`);
    }

    console.log("Seeding complete ✅");
    process.exit();
  } catch (err) {
    console.error("Error seeding users:", err);
    process.exit(1);
  }
}

seedUsers();
