const USER_NAME_KEY = 'advocate_diary_user_name';

export function getStoredUserName(): string {
  try {
    return localStorage.getItem(USER_NAME_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveStoredUserName(name: string): string {
  const cleaned = name.trim();
  try {
    if (cleaned) {
      localStorage.setItem(USER_NAME_KEY, cleaned);
    } else {
      localStorage.removeItem(USER_NAME_KEY);
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
  return cleaned;
}

export function getSplashGreeting(storedName: string): string {
  const cleaned = storedName.trim();
  if (!cleaned) return 'Welcome Sir';
  return `Welcome ${cleaned} Sir`;
}

export function getHeaderGreeting(storedName: string): string {
  const cleaned = storedName.trim();
  if (!cleaned) return 'Good day, Advocate';
  return /^adv\.?\s/i.test(cleaned)
    ? `Good day, ${cleaned}`
    : `Good day, Adv. ${cleaned}`;
}
