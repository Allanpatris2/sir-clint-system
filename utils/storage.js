const fs = require("fs");
const path = require("path");

const DATA_PATH = path.join(__dirname, "..", "data", "db.json");

function readDatabase() {
  try {
    const raw = fs.readFileSync(DATA_PATH, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Unable to read database file", err);
    return { users: {}, history: {} };
  }
}

function writeDatabase(data) {
  try {
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Unable to write database file", err);
    return false;
  }
}

function getUser(username) {
  const db = readDatabase();
  return db.users[username] || null;
}

function setUser(username, userData) {
  const db = readDatabase();
  db.users[username] = userData;
  writeDatabase(db);
}

function getHistoryForUser(username) {
  const db = readDatabase();
  return db.history[username] || [];
}

function setHistoryForUser(username, history) {
  const db = readDatabase();
  db.history[username] = history;
  writeDatabase(db);
}

module.exports = {
  getUser,
  setUser,
  getHistoryForUser,
  setHistoryForUser,
};
