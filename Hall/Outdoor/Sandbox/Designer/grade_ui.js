function fallPanel(r){
 const g=gravitySummary(r),p=fallProposal(r,S.fall??1);
 return section('Grade & burial',label('Uphill sections',units(g.climb))+label('Level length',units(g.level))+label('Below datum',units(g.below))+
   field('fab.grade',S.fall??1,'Min fall · %',0,20,.1)+
   btn('fabFall','Grade between leads','','sdFull','Install graded centreline',!!p.error)+
   help(p.error||('Between nozzles · '+fmt(p.grade,2)+'% running grade with '+units(p.fall)+' total drop. Check the final hydraulic profile.'))+
   (g.climb>.01?help('Uphill sections can retain liquid. Elevation alone does not establish gravity flow.'):''))
}