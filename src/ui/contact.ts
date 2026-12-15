// Delegated, so it survives page swaps. The address is only assembled on click.
export function initContact() {
  document.addEventListener('click', async (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('[data-email]');
    if (!btn) return;
    const out = btn.parentElement!.querySelector('output')!;
    const email = atob(btn.dataset.email!.split('|').join(''));
    try {
      await navigator.clipboard.writeText(email);
      out.textContent = btn.dataset.done!;
    } catch {
      out.textContent = email; // clipboard denied: let the user select it
    }
    setTimeout(() => (out.textContent = ''), 4000);
  });
}
