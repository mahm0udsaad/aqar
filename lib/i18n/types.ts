import type en from "./dictionaries/en.json"
import type enAdmin from "./dictionaries/en-admin.json"
import type enLegal from "./dictionaries/en/legal.json"

export type Dictionary = typeof en & { admin: typeof enAdmin["admin"] } & typeof enLegal
