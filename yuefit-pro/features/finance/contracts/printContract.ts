export function getContractPrintUrl(
  gymSlug: string,
  contractId: string
): string {
  return `/${gymSlug}/contrato/${contractId}/imprimir`;
}

export function printContract(gymSlug: string, contractId: string): void {
  if (typeof window === 'undefined') return;
  const url = getContractPrintUrl(gymSlug, contractId);
  window.open(url, '_blank', 'noopener,noreferrer,width=820,height=920');
}