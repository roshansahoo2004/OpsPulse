export default function Brand() {
  return <div className="flex items-center gap-3 text-xl font-bold tracking-tight">
    <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36">
      <rect width="36" height="36" rx="10" fill="#6057ef"/>
      <path d="M5 19h7l4-11 5 20 4-9h6" stroke="white" strokeWidth="2.5" fill="none" strokeLinejoin="round"/>
    </svg>OpsPulse
  </div>
}

export function Icon({ name }) {
  const paths = {
    Dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    Services: 'M3 3h18v7H3z M3 14h18v7H3z M6 6h3 M6 17h3',
    Incidents: 'M12 3 22 21H2z M12 9v5 M12 16v2'
  }
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24">
    <path d={paths[name]} stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinejoin="round"/>
  </svg>
}
