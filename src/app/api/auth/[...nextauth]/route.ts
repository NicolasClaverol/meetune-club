// Route API d'Auth.js : [...nextauth] capte toutes les adresses /api/auth/*
// (session, déconnexion, jeton anti-CSRF…). Auth.js s'occupe de tout.
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
