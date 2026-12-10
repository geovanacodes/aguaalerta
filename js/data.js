export const risk = {
  Baixo: { className: 'low', color: '#238369' },
  Atenção: { className: 'watch', color: '#c18400' },
  Alto: { className: 'high', color: '#be360b' },
  Crítico: { className: 'critical', color: '#841919' },
};

export const streets = [
  { id: 'corrego', name: 'Rua do Córrego', levels: ['Alto', 'Crítico', 'Alto'], probability: 91, reports: 5, water: '2,1 m', points: [226, 241, 226, 349], marker: [226, 285] },
  { id: 'acacias', name: 'Rua das Acácias', levels: ['Alto', 'Alto', 'Atenção'], probability: 78, reports: 2, water: '1,8 m', points: [31, 234, 425, 234], marker: [304, 234] },
  { id: 'ipes', name: 'Av. dos Ipês', levels: ['Atenção', 'Alto', 'Atenção'], probability: 71, reports: 3, water: '1,7 m', points: [348, 51, 348, 349], marker: [348, 263] },
  { id: 'sol', name: 'Rua do Sol', levels: ['Atenção', 'Atenção', 'Baixo'], probability: 46, reports: 1, water: '1,2 m', points: [31, 143, 425, 143], marker: [383, 143] },
  { id: 'palmeiras', name: 'Rua das Palmeiras', levels: ['Baixo', 'Atenção', 'Baixo'], probability: 38, reports: 0, water: '1,1 m', points: [226, 51, 226, 222], marker: [226, 106] },
  { id: 'verde', name: 'Alameda Verde', levels: ['Baixo', 'Baixo', 'Baixo'], probability: 12, reports: 0, water: '0,8 m', points: [82, 51, 82, 349], marker: [82, 181] },
];

export const horizons = [1, 3, 6];
export const types = ['Rua alagada', 'Bueiro entupido', 'Rua bloqueada', 'Água subindo no córrego'];
export const checklist = [
  'Mochila de emergência pronta',
  'Documentos em saco plástico',
  'Remédios de uso contínuo separados',
  'Lanterna e pilhas testadas',
  'Combinar ponto de encontro com a família',
  'Identificar um vizinho que pode precisar de ajuda',
];
export const initialAlert = 'Rua das Acácias com risco ALTO de alagamento nas próximas 2h. Abrigo no cenário: Escola Paulo Freire, R. do Sol, 120.';
export const draftAlert = 'Rua do Córrego e Rua das Acácias com risco ALTO de alagamento nas próximas 2h. Abrigo no cenário: Escola Paulo Freire, R. do Sol, 120.';
export const channels = ['SMS', 'WhatsApp', 'Voz', 'E-mail'];
