function getEDSCookieValue(cookieName) {
  for (var b = cookieName + "=", c = document.cookie.split(";"), d = 0; d < c.length; d++) {
    for (var e = c[d]; " " === e.charAt(0);)
      e = e.substring(1, e.length);
    if (0 === e.indexOf(b))
      return e.substring(b.length, e.length);
  }
  return "";
}
if (getEDSCookieValue('dfsedskey') === ''){
    var liElements = $('ul.side-navigation li');
    $.each(liElements, function(index, value) {
       if($(this).text().trim() === 'Identity Theft Protection'){$(this).remove();}
    });	
}
