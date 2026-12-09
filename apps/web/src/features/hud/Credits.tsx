const SITE = "https://www.nikolaidev.online/";
const LINKEDIN = "https://www.linkedin.com/in/nikolai-melnichenko/";

const linkClass = "text-white/80 underline-offset-4 hover:text-pink-300 hover:underline";

export function Credits() {
  return (
    <span>
      Nikolai Melnichenko
      <span aria-hidden> · </span>
      <a href={SITE} target="_blank" rel="author noreferrer" className={linkClass}>
        nikolaidev.online
      </a>
      <span aria-hidden> · </span>
      <a href={LINKEDIN} target="_blank" rel="noreferrer" className={linkClass}>
        LinkedIn
      </a>
    </span>
  );
}
