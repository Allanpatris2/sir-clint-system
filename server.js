const path = require("path");
const express = require("express");
const session = require("express-session");
const morgan = require("morgan");

const authRoutes = require("./routes/auth");
const historyRoutes = require("./routes/history");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(morgan("dev"));
app.use(express.json());

app.use(
  session({
    name: "sid",
    secret: process.env.SESSION_SECRET || "electricity-demo-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

app.use("/api/auth", authRoutes);
app.use("/api/history", historyRoutes);

// Serve static UI files from the root of the repo so assets/ and css/ work.
app.use(express.static(path.join(__dirname, "..")));

app.get("/", (req, res) => {
  return res.redirect("/assets/main.html");
});

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
