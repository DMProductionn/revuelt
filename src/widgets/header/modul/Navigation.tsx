import Link from "next/link";

type NavigationProps = {
  onNavigate: () => void;
};

export function Navigation({ onNavigate }: NavigationProps) {
  return (
    <>
      <Link
        className="hover:opacity-70"
        href="/#projects"
        onClick={onNavigate}
      >
        Projects
      </Link>
      <span className="cursor-default" aria-disabled="true">
        Services
      </span>
      <span className="cursor-default" aria-disabled="true">
        About
      </span>
      <span className="cursor-default" aria-disabled="true">
        Contact
      </span>
    </>
  );

}
