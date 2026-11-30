// Focus and scroll together after React commits the selected view.
export function revealAdminView(element:HTMLElement|null){
 if(!element)return;
 element.focus({preventScroll:true});
 element.scrollIntoView({block:'start',behavior:'instant'});
}
