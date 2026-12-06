#!/usr/bin/env node
// Makes the ADMIN_LOGIN_PASSWORD_HASH value for the shared admin login.
// Usage: node scripts/hash-admin-password.mjs
// Type the password twice (it isn't shown), then put the printed line in the server's .env.
import { randomBytes, scryptSync } from "crypto"

// Reads one line without showing it. Leftover typed/piped text is kept for the next question.
let pending = ""
function ask(prompt) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process
    stdout.write(prompt)
    let value = ""
    const finish = () => {
      stdin.setRawMode?.(false)
      stdin.pause()
      stdin.off("data", onData)
      stdin.off("end", finish)
      stdout.write("\n")
      resolve(value)
    }
    const take = (text) => {
      for (let i = 0; i < text.length; i++) {
        const ch = text[i]
        if (ch === "\r" || ch === "\n") {
          pending = text.slice(i + 1).replace(/^\n/, "")
          return true
        }
        if (ch === "\u0003") process.exit(130)
        if (ch === "\u007f" || ch === "\b") value = value.slice(0, -1)
        else value += ch
      }
      return false
    }
    const onData = (chunk) => { if (take(chunk)) finish() }
    const leftover = pending
    pending = ""
    if (take(leftover)) return resolve(value)
    stdin.setRawMode?.(true)
    stdin.setEncoding("utf8")
    stdin.on("data", onData)
    stdin.on("end", finish)
    stdin.resume()
  })
}

const password = await ask("New admin password: ")
if (password.length < 12) {
  console.error("Use at least 12 characters.")
  process.exit(1)
}
if ((await ask("Type it again: ")) !== password) {
  console.error("The two passwords don't match.")
  process.exit(1)
}
const salt = randomBytes(16)
const key = scryptSync(password, salt, 64)
console.log(`\nADMIN_LOGIN_PASSWORD_HASH=scrypt:${salt.toString("base64url")}:${key.toString("base64url")}`)
