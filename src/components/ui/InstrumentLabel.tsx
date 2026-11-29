import { instrumentEmoji } from "@/lib/labels";

// Nom d'un instrument précédé de son emoji : « 🎸 Guitare ».
// L'emoji est décoratif (aria-hidden) : un lecteur d'écran lit seulement
// « Guitare », et non « guitare électrique, Guitare ».
export default function InstrumentLabel({ name }: { name: string }) {
  return (
    <>
      <span aria-hidden="true">{instrumentEmoji(name)}</span> {name}
    </>
  );
}
