const s = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const icons = {
  sante: s('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M3 12h4l2-3 3 6 2-3h7"/>'),
  agenda: s('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
  nourriture: s('<path d="M7 3v8a3 3 0 0 0 6 0V3M10 3v18M17 3c-2 2-2 7 0 9v9"/>'),
  profil: s('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>'),
  seance: s('<path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12" stroke-width="2.2"/>'),
  chrono: s('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4"/>'),
  muscle: s('<path d="M6 15c0-5 3-9 7-10 2 0 3 2 2 3-2 1-3 3-2 5 3-1 6 0 7 3-2 4-8 5-14 3"/>'),
  assiette: s('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>'),
  annee: s('<path d="M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM4 16h4v4H4z"/>'),
};
