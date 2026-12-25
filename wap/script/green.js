var xWidth = "100%",
xHeight = 280,  
now = new Date(),
month = now.getMonth() + 1,
date = now.getDate();
document.write('<' + 'iframe' + ' id="play" name="play" src="/player/' + __NOVELID + '/' + month + ''+ date +'/' + __CHAPTERID + '.html" id="xplayer" width="' + xWidth + '" height="' + xHeight + 'rem" scrolling="no" frameborder="0"' + '>' + '<' + '/iframe' + '>');