const MESSAGES: Record<string, string> = {
  invalid_code: 'Chave inválida. Confira se digitou exatamente como recebeu, sem espaços extras.',
  exhausted: 'Esta chave já atingiu o número máximo de instalações permitidas. Entre em contato com quem distribuiu o sistema para você.',
  network_error: 'Não foi possível conectar à internet para validar a chave. Tente novamente com internet disponível.',
  not_configured: 'A validação de chaves ainda não está configurada neste pacote. Entre em contato com o suporte.',
};

export function licenseErrorMessage(err: unknown): string {
  const key = (err as { body?: { error?: string } })?.body?.error;
  return (key && MESSAGES[key]) ?? 'Não foi possível ativar. Tente novamente.';
}
