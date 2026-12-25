// Ten lots. A tin is color, the way it points (up right down left), length, then its top left square: 'ru200' is red, up, 2 long, at 0,0.
// The line is the fish, front first. tools/lab-sardines/gen.mjs finds lots and the tests prove every one can be won.
export const LEVELS = [
  { size: [4, 4], tins: 'rd212 yl200 ru201 yr221 rd222', line: 'rrryyryryyyrrrr' },
  { size: [4, 5], tins: 'bl210 yd201 yd222 rd211 rr204 rl203 bd231', line: 'yyrrrbbbyrrbbrbryyyrr' },
  { size: [5, 5], tins: 'bl314 yd302 yu241 bd232 ru200 rd243 br211 yl230 rl212', line: 'bbbybbrrrrrryyyyyyyyybbbybrbbrr' },
  { size: [5, 5], tins: 'yr224 rd212 yd200 gu222 br231 gu242 br210 rr204 yr230 rr211', line: 'yyyrrrbgggbbbbbrrryyyrrrygyggy' },
  { size: [5, 6], tins: 'rr300 gu313 yu332 ru340 rl202 yl235 yd223 gl221 bu243 bd204 bl201', line: 'yyggbbgbyrrrbbbyyrrybbrrrrrryygggbrrggyyy' },
  { size: [6, 6], tins: 'yr321 ru302 gu342 bu224 gd234 ru213 yu200 bl223 yl212 rl220 bu250 gu253', line: 'ryygggyrrggrbgbbrryyybbrrbyyybbyrrybgrgggg' },
  { size: [6, 6], tins: 'gl321 yu310 br304 bd251 pr222 yl213 rd234 rd253 pd243 gr205 bl230 ru201 yr245', line: 'yyyprppyybyyyyyyrrrrbbpppbggggbbrgrrrbggbbbgb' },
  { size: [6, 7], tins: 'yr306 yr324 yd313 bd302 rl320 rr336 ru231 bd253 gl223 pl200 gu221 pr235 bl241', line: 'pppbbbrrrrrgggybbyyyybbbpppgggrrrrryyyrrrbbbyyyyyyy' },
  { size: [6, 7], tins: 'pl332 pd353 yu310 gr316 gr324 rd220 rd240 br225 rr205 bu201 yd245 yr223 gr203 bu250', line: 'yybbybgggyyybbbbbbppppprrrgggggrrrrrryggggppyyyygppp' },
  { size: [6, 8], tins: 'rr335 ru320 yr324 br326 gu304 pd352 yr200 gr201 gd232 pr227 br213 ru215 pr231 yd256 br240', line: 'pprrprrryyypppgggbbbbbbbbyyygggrrrrrbbbrrrpyggygyyppypggp' },
];
