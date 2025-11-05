const fs = require('fs');
const path = require('path');
const DATA_PATH = path.join(__dirname, '..', '..', 'public', 'data.json');

function readUsers() {
  try {
    const raw = fs.readFileSync(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed.users || [];
  } catch (err) {
    // If the file doesn't exist or is empty, return an empty array
    if (err.code === 'ENOENT') {
      return [];
    }
    console.error('Failed to read users data:', err);
    return [];
  }
}

function writeUsers(users) {
  try {
    fs.writeFileSync(DATA_PATH, JSON.stringify({ users }, null, 2), 'utf8');
  } catch (err)
    {
    console.error('Failed to write users data:', err);
    }
}

function findUser(predicate) {
    const users = readUsers();
    return users.find(predicate);
}

function addUser(user) {
    const users = readUsers();
    users.push(user);
    writeUsers(users);
}

module.exports = {
    readUsers,
    writeUsers,
    findUser,
    addUser,
};
