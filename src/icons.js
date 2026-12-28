const paths={
 bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
 leaf:'M20.8 3.2C14 7 6.2 3.1 4.1 11.5A7 7 0 0 0 12 20C19 18.8 21.2 12.2 20.8 3.2ZM3 21 15.2 10M9 15v-4',
 ruler:'M2 15 15 2l7 7L9 22ZM6 11l3 3m0-6 2 2m1-5 3 3',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 reset:'M3.8 9A8.6 8.6 0 1 1 4 16M3.5 3.5V9H9',
 expand:'M8.6 4H4v4.6M15.4 4H20v4.6M8.6 20H4v-4.6M15.4 20H20v-4.6',
 shrink:'M4 8.6h4.6V4M20 8.6h-4.6V4M4 15.4h4.6V20M20 15.4h-4.6V20',
 mouse:'M5.5 9a6.5 6.5 0 0 1 13 0v6a6.5 6.5 0 1 1-13 0ZM12 6v4',
 orbit:'M8 16c-3.5-.6-6-2.2-6-4 0-2.6 4.5-4.5 10-4.5s10 1.9 10 4.5c0 2.3-4.1 4.3-9 4.4m2.8-2.9-3 3 3 2.8M9 4l3-1.5L15 4',
 click:'M5 4 20 11 13 13 10 20Z M13 13l6.7 6.7',
 info:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 11.5V17M12 7.4v.2',
 specs:'M3 5v14m18-14v14M7 5h10M7 19h10M3 12h18M7 9l-4 3 4 3m10-6 4 3-4 3',
 up:'M2 12.5 12 18l10-5.5M2 16l10 5.5L22 16M6 9V6l6-3.2L18 6v3l-6 3.5ZM6 6l6 3.2L18 6m-6 3.2v3',
 down:'M2 10 12 4.5 22 10l-10 5.5ZM2 14l10 5.5L22 14M7.5 10 12 7.6l4.5 2.4-4.5 2.4ZM12 8v2.8',
 file:'M13 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9ZM13 3v6h6M9 13h6M9 17h4',
 check:'M4 12l5.5 5.5L20 6.5',close:'m5 5 14 14M19 5 5 19',menu:'M3 6h18M3 12h18M3 18h18',
 trash:'M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6'
}
export const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
