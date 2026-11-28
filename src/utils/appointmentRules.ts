export interface AppointmentInput {
  nomeResponsavel: string;
  telefone: string;
  idadeCrianca?: string;
  servico: string;
  data: string;
  hora: string;
  observacao?: string;
}

export const SERVICE_OPTIONS = [
  'Orientação Parental',
  'Acompanhamento Infantil',
  'Avaliação Psicopedagógica / Neuropsicológica',
  'Grupo de Apoio às Famílias',
  'Controle Parental e Uso Saudável de Telas',
] as const;

export const STANDARD_SLOTS = ['09:00', '10:30', '14:00', '15:30', '17:00'] as const;

export function makeSlotId(data: string, hora: string): string {
  return `${data}_${hora.replace(':', '-')}`;
}

export function generateConfirmationCode(seed?: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  let n = seed ?? Math.floor(Math.random() * 0xffffffff);
  for (let i = 0; i < 6; i++) {
    out += chars[n % chars.length];
    n = Math.floor(n / chars.length) + (i + 7) * 131;
  }
  return `LUD-${out}`;
}

export function validateAppointmentInput(input: AppointmentInput): { valid: boolean; error?: string } {
  const nome = String(input.nomeResponsavel || '').trim();
  const tel = String(input.telefone || '').trim();
  const servico = String(input.servico || '').trim();
  const data = String(input.data || '').trim();
  const hora = String(input.hora || '').trim();

  if (nome.length < 2 || nome.length > 120) {
    return { valid: false, error: 'Informe o nome completo da mãe ou responsável (2 a 120 caracteres).' };
  }
  const digits = tel.replace(/\D/g, '');
  if (digits.length < 8 || tel.length > 30) {
    return { valid: false, error: 'Informe um telefone ou WhatsApp válido com DDD.' };
  }
  if (servico.length < 3 || servico.length > 100) {
    return { valid: false, error: 'Selecione o tipo de atendimento.' };
  }
  const date = /^\d{4}-\d{2}-\d{2}$/.test(data) ? new Date(`${data}T00:00:00Z`) : null;
  if (!date || !Number.isFinite(date.getTime()) || date.toISOString().slice(0,10)!==data) {
    return { valid: false, error: 'Data inválida. Use o formato AAAA-MM-DD.' };
  }
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
    return { valid: false, error: 'Horário inválido. Use o formato HH:MM.' };
  }
  return { valid: true };
}

export function getAvailableSlotsForDate(
  dateIso: string,
  busySlotIds: Set<string> | string[]
): string[] {
  const busy = busySlotIds instanceof Set ? busySlotIds : new Set(busySlotIds);
  return STANDARD_SLOTS.filter((hora) => !busy.has(makeSlotId(dateIso, hora)));
}

export function getNextBusinessDays(fromDate: Date, count = 5): string[] {
  const days: string[] = [];
  const d = new Date(fromDate.getTime());
  while (days.length < count) {
    d.setDate(d.getDate() + 1);
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) {
      days.push(`${String(d.getFullYear()).padStart(4,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);
    }
  }
  return days;
}
