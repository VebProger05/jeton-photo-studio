// Recurring celebrations, not a workday/compensatory leave calendar.
// Fixed dates: ТК РФ, ст. 112. Movable professional days use local Sundays.
const celebrations = {
 '01-01':'Новый год', '01-07':'Рождество Христово',
 '02-23':'День защитника Отечества', '03-08':'Международный женский день',
 '05-01':'Праздник Весны и Труда', '05-09':'День Победы',
 '06-12':'День России', '11-04':'День народного единства'
};
export function holiday(day){
 const md=day.slice(5);
 if(celebrations[md])return celebrations[md];
 if(md>='01-02'&&md<='01-08')return 'Новогодние каникулы';
 if(md>='08-08'&&md<='08-14'&&new Date(day+'T12:00:00').getDay()===0)return 'День строителя';
 if(md>='09-01'&&md<='09-07'&&new Date(day+'T12:00:00').getDay()===0)return 'День нефтяника и газовика';
 return '';
}
