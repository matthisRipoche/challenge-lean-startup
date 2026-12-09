import { getPhotoKey } from "@/lib/photo-data";

// La pastille d'une personne : sa photo si elle en a mis une, son initiale sinon. Décorative :
// le prénom est toujours écrit à côté, ou porté par le lien. `className` : taille et couleurs.
export async function Avatar({ userId, name, className }: { userId: string; name: string; className: string }) {
  const key = await getPhotoKey(userId);
  return (
    <span aria-hidden className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold ${className}`}>
      {name.charAt(0)}
      {key && (
        // eslint-disable-next-line @next/next/no-img-element -- fichier privé servi par redirection signée
        <img src={`/photo/${userId}?v=${key.split("/").at(-1)}`} alt="" className="absolute inset-0 size-full object-cover" />
      )}
    </span>
  );
}
