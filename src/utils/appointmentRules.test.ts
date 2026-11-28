import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAppointmentInput,
  makeSlotId,
  getAvailableSlotsForDate,
  generateConfirmationCode,
  getNextBusinessDays,
} from './appointmentRules';

test('Dirty Dozen schema invariants block malformed appointments', () => {
  assert.equal(validateAppointmentInput({
    nomeResponsavel: 'A',
    telefone: '91999999999',
    servico: 'Orientação Parental',
    data: '2026-12-01',
    hora: '09:00',
  }).valid, false);

  assert.equal(validateAppointmentInput({
    nomeResponsavel: 'Maria Silva',
    telefone: '123',
    servico: 'Orientação Parental',
    data: '2026-12-01',
    hora: '09:00',
  }).valid, false);

  assert.equal(validateAppointmentInput({
    nomeResponsavel: 'Maria Silva',
    telefone: '(91) 99999-8888',
    servico: 'Orientação Parental',
    data: '01/12/2026',
    hora: '09:00',
  }).valid, false);

  assert.equal(validateAppointmentInput({
    nomeResponsavel: 'Maria Silva',
    telefone: '(91) 99999-8888',
    servico: 'Orientação Parental',
    data: '2026-12-01',
    hora: '09:00',
  }).valid, true);
});

test('slot availability and confirmation code format are deterministic and safe', () => {
  const slotId = makeSlotId('2026-12-01', '14:00');
  assert.equal(slotId, '2026-12-01_14-00');

  const available = getAvailableSlotsForDate('2026-12-01', ['2026-12-01_09-00', '2026-12-01_14-00']);
  assert.deepEqual(available, ['10:30', '15:30', '17:00']);

  const code = generateConfirmationCode(123456);
  assert.match(code, /^LUD-[A-Z0-9]{6}$/);
});


test('invalid calendar days and out-of-range hours are rejected',()=>{
  const base={nomeResponsavel:'Teste Local',telefone:'(91) 99999-8888',servico:'Orientação Parental',data:'2028-02-29',hora:'09:00'};
  assert.equal(validateAppointmentInput(base).valid,true);
  for(const data of ['2026-02-29','2026-02-30','2026-04-31','2026-13-01','2026-00-01'])assert.equal(validateAppointmentInput({...base,data}).valid,false,data);
  for(const hora of ['24:00','09:60','99:99'])assert.equal(validateAppointmentInput({...base,hora}).valid,false,hora);
});
test('business days preserve the local calendar at night',()=>{
  const prior=process.env.TZ;
  try{process.env.TZ='America/Cuiaba';assert.deepEqual(getNextBusinessDays(new Date(2026,10,27,23,30),2),['2026-11-30','2026-12-01']);}
  finally{if(prior===undefined)delete process.env.TZ;else process.env.TZ=prior;}
});
