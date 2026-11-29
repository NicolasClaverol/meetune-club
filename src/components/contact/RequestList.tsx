import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import type { ContactRequestItem } from "@/lib/contacts";
import { REQUEST_STATUS_LABELS } from "@/lib/labels";

// Date lisible en français : « 29 novembre 2026 ».
const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" });

interface RequestListProps {
  title: string;
  /** Texte affiché quand la liste est vide. */
  emptyText: string;
  requests: ContactRequestItem[];
}

// Liste de demandes (reçues ou envoyées) : même affichage pour les deux.
export default function RequestList({ title, emptyText, requests }: RequestListProps) {
  return (
    <section>
      <h2 className="text-xl font-bold">
        {title} <span className="text-muted">({requests.length})</span>
      </h2>

      {requests.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-white/10 bg-surface px-6 py-8 text-center text-muted">
          {emptyText}
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-4">
          {requests.map((request) => (
            <li key={request.id}>
              <article className="rounded-2xl border border-white/10 bg-surface p-5">
                <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {/* Tout compte qui écrit a un profil (vérifié à l'envoi). Par
                      prudence, on gère quand même l'absence de profil. */}
                  {request.other ? (
                    <>
                      <Avatar name={request.other.name} hue={request.other.hue} />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/musiciens/${request.other.id}`}
                          className="font-bold underline-offset-4 hover:underline"
                        >
                          {request.other.name}
                        </Link>
                        <p className="text-sm text-muted">
                          <time dateTime={request.createdAt.toISOString()}>
                            {dateFormat.format(request.createdAt)}
                          </time>
                        </p>
                      </div>
                    </>
                  ) : (
                    <p className="flex-1 text-muted">Musicien sans profil</p>
                  )}
                  <Badge variant={request.status === "ACCEPTED" ? "primary" : "neutral"}>
                    {REQUEST_STATUS_LABELS[request.status]}
                  </Badge>
                </header>

                {/* whitespace-pre-line : garde les retours à la ligne du message.
                    break-words : un mot très long ne déborde pas sur mobile. */}
                <p className="mt-4 whitespace-pre-line break-words text-muted">{request.message}</p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
