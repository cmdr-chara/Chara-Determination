// Coordinates are in the 1920 × 1080 drawing. The far eye has its own projection.
'use strict';
window.Portrait = (() => {
  const tau = Math.PI * 2;
  const path = svg => new Path2D(svg);
  const clamp = x => Math.max(0, Math.min(1, x));
  const mix = (a,b,f) => a+(b-a)*f;
  const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
  function random(seed) {
    return () => { seed = (Math.imul(seed,1664525)+1013904223) >>> 0; return seed/4294967296; };
  }
  function buffer(w,h,paint) {
    const b=document.createElement('canvas');
    b.width=w; b.height=h;
    paint(b.getContext('2d'),w,h);
    return b;
  }
  function stops(gradient, colors) {
    for (const [at,color] of colors) gradient.addColorStop(at,color);
    return gradient;
  }
  const ramp = (c,x,y,u,v,colors) => stops(c.createLinearGradient(x,y,u,v),colors);
  function radial(c,x,y,r,colors) {
    return stops(c.createRadialGradient(x,y,0,x,y,r),colors);
  }
  function cloud(rgb,soft=false) {
    return buffer(256,256, c=>{
      const a=soft?[1,.83,.47,.12,0]:[1,.51,.17,.036,0];
      c.fillStyle=radial(c,128,128,128,[0,.19,.43,.74,1].map((x,i)=>[x,'rgba('+rgb+','+a[i]+')']));
      c.fillRect(0,0,256,256);
    });
  }
  const red=cloud('255,12,34'), rose=cloud('255,51,60',true), warm=cloud('255,104,48'), pearl=cloud('255,210,183');
  function glow(c, sprite, x,y,rx,ry,opacity) {
    if (opacity<.002) return;
    const prev=c.globalAlpha;
    c.globalAlpha=clamp(prev*opacity);
    c.drawImage(sprite,x-rx,y-ry,rx*2,ry*2);
    c.globalAlpha=prev;
  }
  function oval(c,x,y,rx,ry,color,angle=0) {
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,tau);
    c.fillStyle=color; c.fill();
  }
  function star(c,x,y,r,skew,alpha) {
    if(alpha<=.005 || r<=0) return;
    c.save(); c.translate(x,y); c.scale(r,r*skew);
    c.globalAlpha*=clamp(alpha);
    c.fillStyle='#ffe2c9'; c.fill(glint);
    c.restore();
  }
  const glint=path('M-1 0 Q-.059 -.035 0 -1 Q.053 -.047 1 0 Q.048 .04 0 1 Q-.052 .05 -1 0Z');
  // Only for the click effect away from the eyes.
  const heartShape=path('M-6.5 -4.5 H-5.5 V-5.5 H-2.5 V-4.5 H-1.5 V-3.5 H1.5 V-4.5 H2.5 V-5.5 H5.5 V-4.5 H6.5 V-1.5 H5.5 V-.5 H4.5 V.5 H3.5 V1.5 H2.5 V2.5 H1.5 V3.5 H.5 V4.5 H-.5 V3.5 H-1.5 V2.5 H-2.5 V1.5 H-3.5 V.5 H-4.5 V-.5 H-5.5 V-1.5 H-6.5Z');
  function heart(c,x,y,r,hot=0) {
    c.save(); c.translate(x,y); c.scale(r/6.5,r/6.5); c.translate(0,.5);
    c.fillStyle=ramp(c,0,-5,0,4.5,[[0,hot>.8?'#fffbd9':'#ffb099'],[.22,hot>.8?'#ff8b79':'#ff383b'],[.61,'#ff0a26'],[1,'#ab0019']]);
    c.fill(heartShape);
    c.fillStyle='#fff4d8';
    c.fillRect(-4.5,-4.5,2,1); c.fillRect(-5.5,-3.5,1,1);
    c.restore();
  }
  const eyes=[
    {
      x:761, y:560, far:false, slant:-.02, radius:102,
      socket:path('M275 457 Q361 397 480 366 C555 341 691 334 777 356 C900 387 986 492 1013 663 Q1019 690 999 708 Q991 728 973 733 C875 758 676 768 556 743 Q492 730 422 699 Q330 655 285 550 Q267 510 275 457Z'),
      shadow:path('M259 507 Q449 385 681 393 C840 397 952 473 1010 562 L993 318 L267 279Z'),
      iris:path('M758 417 C817 417 862 478 863 560 C864 641 819 704 763 704 C705 704 659 645 659 559 C660 480 704 417 758 417Z'),
      px:-9, py:1, sparkX:48, sparkY:-35, pupilX:23.6,pupilY:37.5,
      box:[251,320,785,456], sclera:[646,576,420],
    },
    {
      x:1521, y:560, far:true, slant:.196, radius:40,
      socket:path('M1447 609 Q1453 496 1511 426 C1535 399 1557 386 1579 389 Q1612 395 1614 488 C1614 546 1590 670 1543 703 Q1505 738 1470 731 Q1444 700 1447 609Z'),
      shadow:path('M1448 553 C1491 445 1535 414 1575 436 Q1607 458 1615 533 L1631 373 L1441 379Z'),
      iris:path('M1535 464 C1561 464 1573 514 1559 571 C1549 619 1528 656 1504 655 C1481 654 1470 605 1482 553 C1493 497 1516 465 1535 464Z'),
      px:-11.5,py:2,sparkX:18,sparkY:-29,pupilX:10,pupilY:28,
      box:[1430,373,202,373], sclera:[1527,567,206]
    }
  ];
  // Build once. Reuse the ink, highlights and color split of the original irises.
  function buildEye(e,art) {
    const [x,y,w,h]=e.box;
    e.white=buffer(w,h,c=>{
      c.translate(-x,-y);
      c.fillStyle=radial(c,...e.sclera,[[0,'#e1ccdb'],[.35,'#bbb1cf'],[.73,'#9799bf'],[1,'#606388']]);
      c.fill(e.socket); c.clip(e.socket);
      c.fillStyle='rgba(55,41,85,.26)'; c.fill(e.shadow);
      c.fillStyle=ramp(c,0,y,0,y+h,[[0,'#0e0a36a6'],[.46,'#301a4c10'],[.76,'#eb699009'],[1,'#ff686530']]);
      c.fillRect(x,y,w,h);
    });
    e.void=buffer(w,h,c=>{
      c.translate(-x,-y);
      c.fillStyle=radial(c,...e.sclera,[[0,'#160411'],[.56,'#06020b'],[.94,'#240316'],[1,'#501024']]);
      c.fill(e.socket);
      c.clip(e.socket);
      c.lineWidth=7; c.strokeStyle='#6b061e7d'; c.stroke(e.socket);
      c.lineWidth=2; c.strokeStyle='#e22539aa'; c.stroke(e.socket);
    });
    e.tint=buffer(256,332,c=>{
      c.translate(128,166); c.translate(-e.x,-e.y);
      c.clip(e.iris);
      c.drawImage(art,e.x-128,e.y-166,256,332,e.x-128,e.y-166,256,332);
      c.lineWidth=e.far?5:7; c.strokeStyle='#06010b'; c.stroke(e.iris);
      c.translate(e.x,e.y); c.rotate(e.slant);
      c.scale(e.radius/102,e.far?.665:1);
      const rng=random(27371);
      c.globalCompositeOperation='screen';
      // Layer translucent filaments between the pupil and limbal ring.
      for(let j=0;j<155;j++) {
        const a=tau*rng(), l=35+25*rng(), u=69+17*rng(), d=.006+rng()*.027;
        const f=.07+Math.max(0,Math.sin(a))*.3;
        c.fillStyle='rgba(255,60,31,'+(f*rng())+')';
        c.beginPath();
        c.moveTo(l*Math.cos(a)-5,1.43*l*Math.sin(a));
        c.lineTo(u*Math.cos(a),1.43*u*Math.sin(a));
        c.lineTo((u-6)*Math.cos(a+d),1.43*(u-6)*Math.sin(a+d));
        c.fill();
      }
      c.lineWidth=1.6;
      c.strokeStyle='#ff5942aa'; c.beginPath(); c.ellipse(0,0,80,116,0,.7,2.4); c.stroke();
      c.strokeStyle='#ff9979ab'; c.lineWidth=3.4;
      c.beginPath(); c.ellipse(1,1,71,107,0,1.11,1.84); c.stroke();
      glow(c,rose,0,84,89,87,.66); glow(c,warm,0,115,60,18,.75);
      c.globalCompositeOperation='source-over';
      c.fillStyle=ramp(c,0,-143,0,20,[[0,'#090111ca'],[.72,'#24001710'],[1,'#4d012400']]);
      c.fillRect(-135,-155,270,173);
    });
  }
  // Each iris has a common circular coordinate system. Project it onto the tilted
  // ellipse of the corresponding eye after painting the individual layers.
  const eclipse={rim:'#ff283e', hot:'#ff8360', base:'#870016', shade:'#1a0011', light:red, core:rose};

  function ring(c,x,y,rx,ry,from,to,ink,w) {
    c.strokeStyle=ink; c.lineWidth=w; c.beginPath();
    c.ellipse(x,y,rx,ry,0,from,to); c.stroke();
  }
  function buildLens(l) {
    const seed=random(824);
    l.texture=buffer(256,256,c=>{
      c.translate(128,128);
      oval(c,0,0,101,101,'#07010e');
      oval(c,0,0,94,94,ramp(c,0,-94,0,94,[
        [0,'#080311'],[.32,l.shade],[.68,l.base],[.92,l.rim],[1,l.hot]
      ]));
      for(let j=0;j<225;j++) {
        const a=tau*seed(), len=33+seed()*36, end=83+10*seed(), d=.008+.047*seed();
        c.globalAlpha=(.025+.19*seed())*(.63+.37*Math.sin(a));
        c.fillStyle=j%3===0?'#11010c':l.hot;
        c.beginPath();c.moveTo(len*Math.cos(a-.032),len*Math.sin(a-.032));
        c.lineTo(end*Math.cos(a),end*Math.sin(a));
        c.lineTo((end-3)*Math.cos(a+d),(end-3)*Math.sin(a+d));
        c.closePath();c.fill();
      }
      c.globalAlpha=1;
      c.globalCompositeOperation='screen';
      glow(c,l.light,0,42,96,81,.55);
      glow(c,l.core,0,73,71,29,.7);
      ring(c,0,0,94,94,-.77,4.52,l.rim,2.1);
      ring(c,0,0,89,89,.35,2.26,l.hot,1.9);
      ring(c,0,0,82,82,1.12,2.01,l.hot,3);
    });
  }
  function darkLens(c,e,s,opacity) {
    if(opacity<.001)return;
    const l=eclipse, f=e.far;
    const {t,pulse,focus,light}=s;
    c.save();
    c.globalAlpha=opacity;
    c.rotate(e.slant);
    c.scale(e.radius/100,(f?94:140)/100);
    c.drawImage(l.texture,-128,-128);
    const beat=1+.02*Math.cos(2.2*t)+.06*pulse+.10*focus;
    c.save();
    c.translate(-4,1);
    c.scale(beat,beat);
    c.globalCompositeOperation='screen';
    glow(c,red,0,0,71,73,.79*light);
    ring(c,0,0,39,42,.61,2.85,'#ff473b',1.8);
    c.globalCompositeOperation='source-over';
    oval(c,0,0,32,35,'#0a010b');
    ring(c,0,0,32,35,3.8,6.6,'#ff6572',1.15);
    c.restore();
    c.globalCompositeOperation='screen';
    const a=1.04+.27*Math.sin(t*1.9);
    ring(c,0,0,87,87,a,a+.48,l.hot,2.5);
    glow(c,l.core,Math.cos(a+.24)*86,Math.sin(a+.24)*86,28,21,.36*light);
    c.restore();
  }

  // Traced hair highlights follow the curves of the supplied illustration.
  const filaments = [
    ['M1006 828 Q1123 725 1137 449 Q1146 241 1106 105',4,0],
    ['M1052 860 C1250 762 1314 646 1373 509 Q1413 410 1425 254',2.4,.7],
    ['M1184 888 C1353 730 1427 542 1453 398 Q1472 226 1429 46',4,.3],
    ['M1078 845 Q1191 749 1237 518',1.8,1.3],
    ['M774 994 C546 1014 365 938 265 775 C208 686 168 535 144 370',4,3.8],
    ['M527 1081 Q397 1053 244 886',2.2,4.1],
    ['M243 402 Q442 292 526 91',1.5,3.6],
    ['M371 352 Q516 244 602 3',1.7,3.9],
    ['M1633 893 Q1637 786 1590 677',2.3,1.9],
    ['M1638 698 Q1860 517 1823 1',3,2.2],
    ['M1722 722 Q1902 602 1930 359',2,2.7],
    ['M391 689 Q602 805 949 743',1.1,.65],
    ['M1471 734 Q1514 770 1583 651',1.1,.95]
  ].map(([svg,w,phase])=>[path(svg),w,phase]);
  // Storyfell. Both lids have their own silhouettes in the perspective of the
  // drawing. Paint the skin once, then move the irises *behind* the lash line.
  const storyEyes=[
    {
      x:708,y:544,rx:178,ry:185,angle:-.046,dx:89,dy:20,
      opening:path('M277 522 C444 429 814 397 983 578 Q987 584 984 588 C764 555 557 677 362 595 Q310 573 277 522Z'),
      shadow:path('M267 558 C471 457 796 449 1003 608 L1020 318 L236 310Z'),
      rim:path('M289 529 C416 452 756 382 957 552 Q784 397 480 460 Q369 478 289 529Z')
    },
    {
      x:1534,y:533,rx:50,ry:119,angle:.28,dx:19,dy:18,
      opening:path('M1454 600 C1469 507 1558 436 1631 481 Q1614 554 1559 575 C1529 586 1489 585 1454 600Z'),
      shadow:path('M1448 617 C1490 510 1578 476 1649 505 L1650 359 L1422 359Z'),
      rim:path('M1456 593 Q1518 441 1629 480 Q1533 430 1456 593Z')
    }
  ];
  // The profile meets the same hairline in all three portraits. Continue
  // the lock behind it before filling the skin so the old tip cannot show.
  const profileEdge='C1642 908 1659 917 1659 934 C1659 960 1612 1029 1586 1084 ';
  function sideLock(c) {
    c.fillStyle=ramp(c,0,800,0,1080,[[0,'#321b1e'],[.58,'#351e21'],[1,'#392023']]);
    c.fill(path('M1629 795 C1690 814 1731 922 1792 936 Q1807 989 1804 1084 H1540 L1610 912 Q1630 860 1629 795Z'));
    c.fillStyle='#16090f';
    c.fill(path('M1653 801 C1682 921 1724 1011 1781 1084 H1775 C1718 1013 1674 920 1648 801Z'));
    c.fillStyle='#250e1991';
    c.fill(path('M1630 892 Q1660 944 1720 1084 H1580Z'));
  }
  function softProfile(c,pink=false) {
    // Let the bridge fade into the complexion below the eye. A small
    // reflected highlight follows the rounded tip inside the silhouette.
    c.fillStyle=ramp(c,1517,795,1632,901,[[0,pink?'#63103700':'#401d2400'],
      [.56,pink?'#70164465':'#49212b55'],[1,pink?'#581036aa':'#351820aa']]);
    c.fill(path('M1512 782 C1532 822 1578 864 1627 896 L1627 891 Q1546 833 1512 782Z'));
    c.fillStyle=pink?'#4c103e94':'#280f1b8c';
    c.fill(path('M1627 891 C1649 908 1663 916 1663 934 C1663 963 1616 1029 1590 1084 L1586 1084 C1612 1029 1659 960 1659 934 C1659 917 1642 908 1627 896Z'));
    c.fillStyle=ramp(c,1604,894,1656,944,[[0,'#ffe4d900'],[.63,'#ffe0ce31'],[1,'#ffe6d200']]);
    c.fill(path('M1594 875 Q1657 918 1654 937 Q1651 951 1642 965 C1657 925 1639 914 1594 875Z'));
  }
  function originalProfile(c) {
    sideLock(c);
    c.fillStyle=ramp(c,1460,749,1618,1073,[[0,'#a3806f'],[.24,'#a07d6e'],[.47,'#9f7c6d'],[.68,'#9c7b6d'],[1,'#98776a']]);
    c.fill(path('M1456 741 Q1492 754 1533 739 Q1587 758 1614 781 Q1631 833 1627 896 '+profileEdge+'H1430 Q1361 880 1456 741Z'));
    c.fillStyle=ramp(c,0,745,0,793,[[0,'#554051ba'],[1,'#70505900']]);
    c.fill(path('M1474 746 Q1491 775 1521 796 Q1507 760 1531 739 Q1504 751 1474 746Z'));
    c.fillStyle='#180910';
    c.fill(path('M1463 724 C1472 741 1496 747 1546 723 Q1519 752 1488 750 C1477 750 1471 741 1463 724Z M1617 770 Q1633 840 1627 896 L1634 896 Q1638 835 1617 770Z'));
    softProfile(c);
  }
  // StoryFell has one skin surface from the brow to the bottom of the frame.
  // Follow the silhouette and fringe so no patch ends in the middle of a cheek.
  const storySkin=path(
    'M248 451 C362 370 485 211 542 108 C678 107 864 155 968 199 '+
    'Q1063 350 1093 461 C1109 629 1097 735 1006 828 '+
    'Q1041 804 1164 675 C1121 808 1104 852 1027 873 Q1141 846 1277 732 '+
    'Q1250 831 1184 890 C1327 776 1431 593 1457 399 Q1531 263 1564 149 '+
    'L1606 211 Q1565 251 1541 296 L1566 286 L1619 230 Q1652 282 1664 346 '+
    'L1677 353 Q1632 443 1587 667 Q1633 776 1627 896 '+profileEdge+
    'H540 Q450 1026 379 969 C491 1011 713 1010 772 994 '+
    'C607 990 467 943 339 842 '+
    'Q253 644 248 451Z');
  function paintStorySkin(c) {
    c.fillStyle=ramp(c,250,0,1768,0,[
      [0,'#90706a'],[.25,'#98776c'],[.55,'#a3806f'],[.76,'#a17e6e'],[1,'#9b796d']]);
    c.fill(storySkin);
    // Keep the cast shadow above the skin.
    c.fillStyle='#604955';
    c.fill(path('M379 969 Q469 998 587 1003 Q663 1033 736 1038 Q551 1060 379 969Z'));
    c.fillStyle='#16090f';
    c.fill(path('M1587 667 Q1633 776 1627 896 L1634 896 Q1639 776 1587 667Z'));
    softProfile(c);
  }
  function storyFringe(c,ink) {
    // Both edges of each lock run from the eyebrow to the point. Keep the
    // joins inside the black arch, including the edges of the cast shadows.
    ink('#5d4655','M246 451 Q252 590 289 709 Q267 562 281 450 L419 381 C562 309 643 231 704 122 Q616 105 542 108 C476 233 349 376 246 451Z');
    ink('#1e101a','M241 355 Q343 337 457 242 Q348 387 242 464Z');
    ink('#080206','M242 468 C372 362 484 211 551 107 L541 107 C470 227 357 370 242 462Z');
    ink(ramp(c,380,0,586,0,[[0,'#90706a'],[1,'#95736b']]),
      'M348 373 C439 315 518 223 577 108 L597 109 C550 225 465 335 348 373Z');
    ink(ramp(c,0,113,0,327,[[0,'#301c1f'],[1,'#351f21']]),
      'M331 392 C448 341 547 242 594 109 L664 119 C599 264 476 345 331 392Z');
    ink('#0d0509','M331 392 C445 338 545 243 592 108 L602 109 C544 254 450 344 331 392Z '+
      'M331 392 C479 334 599 247 660 119 L670 120 C601 259 482 340 331 392Z');
    ink('#644f5a','M827 151 Q899 174 955 194 Q1050 348 1133 472 L1093 465 Q988 401 827 151Z');
    ink('#382023','M847 156 L921 181 Q981 318 1048 427 Q958 347 847 156Z');
    ink('#0b0409','M847 156 Q956 347 1048 428 Q955 309 855 159Z M912 179 Q1000 354 1048 428 Q1002 338 925 184Z');
    ink('#382023','M929 187 L981 202 Q1013 268 1074 332 L1020 296Z');
    ink('#422426','M942 194 L1074 332 L1132 470 Q1038 361 942 194Z');
    ink('#0b0409','M937 189 Q1035 367 1132 473 Q1050 371 946 192Z');
    ink('#030103','M453 113 C618 72 875 146 1019 218 C875 182 667 111 453 113Z');
  }
  // Reuse the clean skin and locks underneath alternate eyelid designs.
  function paintFace(c,art,variant) {
    c.drawImage(art,0,0);
    sideLock(c);
    const ink=(color,svg)=>{c.fillStyle=color;c.fill(path(svg));};
    const black='#0b0209';
    // Restore the contours of the hair crossing the old upper lashes.
    ink('#2b181c','M137 381 L237 383 L246 537 L155 516 L123 456Z');
    ink('#1e101a','M231 372 L362 322 L470 282 L261 542 L237 510Z');
    ink('#070206','M233 373 Q231 485 252 588 Q241 514 241 364Z');
    ink('#311b1e','M1462 460 L1577 362 L1670 340 L1704 457 L1703 535 L1610 546 L1590 670 L1589 702 L1488 755 L1453 684Z');
    ink('#10040a','M1621 644 Q1631 460 1681 344 Q1644 452 1621 644Z M1666 300 L1725 470 Q1699 408 1666 300Z');
    if(variant==='storyfell') paintStorySkin(c);
    else {
      const skin=ramp(c,250,0,1085,0,[[0,'#90706a'],[.46,'#98776c'],[1,'#a3806f']]);
      ink(skin,'M248 451 Q447 337 627 189 L864 192 Q1017 355 1081 462 L1080 675 Q1065 762 1001 839 L537 811 L360 777 L307 714 Q254 555 248 451Z');
    }
    if(variant==='storyfell') storyFringe(c,ink);
    else {
      ink('#5d4655','M246 451 Q252 590 289 709 Q267 562 281 450 L419 381 Q580 300 667 188 L622 188 Q553 272 487 298Z');
      ink('#1e101a','M241 355 Q343 337 457 242 Q348 387 242 464Z');
      ink('#080206','M242 468 Q373 354 487 190 Q376 365 242 462Z');
      ink('#351f21','M331 391 Q504 326 569 187 L625 187 Q519 325 331 391Z');
      const lock='M331 392 Q512 329 630 182 L621 184 Q506 325 331 392Z ';
      ink('#0d0509',lock+'M331 392 Q490 321 564 188 L572 188 Q496 326 331 392Z');
      const fringe='M849 192 ';
      ink('#644f5a',fringe+'L952 227 Q1050 348 1133 472 L1093 465 Q1000 432 849 192Z');
      ink('#382023','M859 178 L930 206 Q985 326 1048 427 Q958 347 859 178Z');
      ink('#0b0409','M855 173 Q956 347 1048 428 Q955 309 862 177Z M922 192 Q1000 354 1048 428 Q1002 338 935 209Z');
      ink('#422426','M951 217 L1074 332 L1132 470 Q1038 361 951 217Z');
      ink('#0b0409','M947 213 Q1035 367 1132 473 Q1050 371 955 214Z');
      ink('#9e7d6e','M1411 556 Q1458 400 1530 322 L1654 320 L1677 353 Q1632 443 1587 667 L1605 727 Q1586 766 1531 792 Q1363 645 1411 556Z');
    }
    ink('#614d57','M1462 462 Q1512 346 1555 287 Q1533 350 1513 445Z M1651 306 Q1672 378 1585 675 Q1635 457 1679 353Z');
    ink('#0d040a','M1584 672 Q1604 719 1618 754 L1589 662 Q1601 555 1649 450 Q1596 556 1584 672Z');
    // Extend the distant brow into the shadow above the narrow eye.
    ink(black,'M1458 518 Q1492 357 1566 249 L1584 258 Q1499 366 1458 518Z');
    ink('#3e2124','M1354 669 Q1428 542 1453 370 Q1437 557 1354 669Z');
    ink('#0e060b','M1350 681 Q1433 532 1455 381 Q1442 551 1350 681Z');
  }
  function buildStory(art) {
    const base=buffer(1920,1080,c=>{
      paintFace(c,art,'storyfell');
      const ink=(color,svg)=>{c.fillStyle=color;c.fill(path(svg));};
      const black='#0b0209';
      // Cast shadow, warmth on the lower lids and the cheeks.
      c.fillStyle=ramp(c,0,0,0,1080,[[0,'#12031499'],[.25,'#27051381'],[.52,'#2c061751'],[.86,'#660c2330'],[1,'#b21e303b']]);
      c.fillRect(0,0,1920,1080);
      const shade=(x,y,w,h,color,mid)=>{
        c.save();c.translate(x,y);c.scale(w,h);
        c.fillStyle=radial(c,0,0,1,[[0,color],[.6,mid],[1,'#25001200']]);c.fillRect(-1,-1,2,2);
        c.restore();
      };
      shade(601,503,578,279,'#220414ea','#3e061693');
      shade(1552,528,219,279,'#240312dd','#45092392');
      shade(538,635,421,173,'#9b12277e','#740b2081');
      shade(1575,596,134,144,'#971a2e8a','#810a2249');
      ink(ramp(c,0,526,0,686,[[0,'#12000b85'],[.45,'#32061764'],[1,'#9b233200']]),
        'M245 493 C357 639 533 603 637 579 Q851 506 987 586 Q827 590 673 683 Q378 796 259 615Z M1448 607 Q1572 573 1643 462 Q1613 607 1561 645 Q1519 625 1448 607Z');
      const pen=random(621);
      for(const [x,y,n,step,skew] of [[350,625,23,15,1],[1497,606,10,10,.64]]){
        for(let i=0;i<n;i++){
          const a=x+i*step+4*pen(), b=y+Math.sin(3.9*i/n)*18+13*pen()-i*(n<15?4:.1);
          const length=(15+37*pen())*skew;
          c.strokeStyle='rgba(68,6,25,'+(.085+pen()*.23)+')'; c.lineWidth=.85+2.6*pen();
          c.beginPath();c.moveTo(a,b);c.lineTo(a-length*.55,b+length);c.stroke();
        }
      }
      // Tapered folds, the black wing and individual little lashes.
      ink('#220611','M344 401 Q643 241 931 430 Q652 263 344 401Z M413 389 C637 293 864 381 965 503 Q796 310 413 389Z M1496 427 Q1579 361 1641 402 Q1589 365 1496 427Z');
      ink('#e2817561','M451 384 Q681 305 872 431 Q684 316 451 384Z M1531 415 Q1587 374 1643 413 Q1588 378 1531 415Z');
      ink(black,'M134 460 Q231 496 347 455 C536 383 766 357 914 490 Q973 544 1005 604 Q896 559 639 611 Q423 656 310 580 Q257 553 237 517Z');
      ink(black,'M223 503 Q197 487 152 431 Q202 472 287 465Z M270 484 Q228 445 208 409 Q264 465 351 454Z M336 459 Q303 447 278 414 Q309 445 391 438Z M354 458 Q354 425 331 396 Q367 430 408 431Z M426 430 Q401 413 386 387 Q421 422 481 415Z M246 522 Q204 508 172 510 Q208 495 259 491Z M273 548 Q268 557 242 560 L221 558 L274 523Z M320 564 Q314 579 281 585 Q343 585 364 580Z M374 586 Q365 609 342 612 L425 603Z M457 610 L426 633 Q466 620 503 617Z');
      ink(black,'M1443 615 Q1467 456 1571 434 Q1648 432 1707 384 Q1691 425 1651 460 Q1607 581 1560 583 Q1492 592 1443 615Z M1574 447 Q1644 420 1660 385 Q1640 436 1617 449Z M1621 445 Q1674 445 1716 425 Q1682 462 1634 474Z M1620 478 Q1647 481 1693 472 Q1665 496 1612 501Z M1609 508 Q1643 509 1669 497 Q1648 520 1607 527Z M1597 541 L1635 543 L1581 559Z');
      ink('#320613','M276 586 Q430 716 810 615 Q425 701 276 586Z M767 623 Q896 585 978 610 Q856 592 767 623Z M1480 608 Q1578 600 1599 564 Q1564 596 1480 608Z');
      ink('#ef9f9661','M437 636 Q531 653 686 624 Q527 662 437 636Z M1507 606 Q1550 599 1578 584 Q1540 607 1507 606Z');
      // Narrow strokes of reflected red in the fringe and the side locks.
      ink(ramp(c,0,45,0,950,[[0,'#ab313100'],[.29,'#c9464346'],[.71,'#e647445c'],[1,'#ff836580']]),
        'M1009 826 Q1200 646 1103 83 Q1217 630 1009 826Z M1035 869 Q1321 776 1414 334 Q1331 776 1035 869Z M1187 884 Q1532 528 1429 61 Q1541 530 1187 884Z M1633 697 Q1816 550 1831 69 Q1836 535 1633 697Z M1650 877 Q1630 711 1592 670 Q1636 741 1650 877Z M159 563 Q277 978 753 994 Q268 995 159 563Z M212 409 Q498 223 520 45 Q487 237 212 409Z');
      ink('#cb42443d','M353 392 Q517 319 576 205 Q508 332 353 392Z M1006 839 Q1230 634 1232 269 Q1238 601 1006 839Z M1255 799 Q1363 686 1405 491 Q1360 700 1255 799Z');
      c.fillStyle=radial(c,933,522,1031,[[0,'#1c000700'],[.52,'#1c021419'],[1,'#080210ba']]);
      c.fillRect(0,0,1920,1080);
    });
    const iris=buffer(400,400,c=>{
      c.translate(200,200);
      oval(c,0,0,192,192,'#1b030b');
      oval(c,0,0,182,182,ramp(c,0,-108,0,127,[[0,'#1a0109'],[.29,'#5b0410'],[.55,'#a40c1b'],[.78,'#cd1f2c'],[1,'#ff6161']]));
      const rng=random(9925);
      for(let j=0;j<258;j++){
        const a=tau*rng(), len=25+110*rng(),end=138+42*rng();
        c.fillStyle=j%3===0?'#380210':'#ffb4a1'; c.globalAlpha=.008+rng()*.061;
        c.beginPath();c.moveTo(len*Math.cos(a+.037),len*Math.sin(a+.037));
        c.lineTo(end*Math.cos(a),end*Math.sin(a));c.lineTo((end-8)*Math.cos(a+.044),(end-8)*Math.sin(a+.044));
        c.closePath();c.fill();
      }
      c.globalAlpha=1;
      ring(c,0,0,178,178,-.2,3.8,'#ff706858',3);
      ring(c,0,0,168,168,2.1,3.26,'#ff685c7a',2);
    });
    return {base,iris};
  }
  // StoryFell · Black Rose. The change of lens happens behind a blink.
  // Bake the fine radial fibres once, not once per eye and frame.
  let roseLens;
  function buildRoseLens(){
    return buffer(512,512,c=>{
      c.translate(256,256);
      const rng=random(0x5f311);
      oval(c,0,0,248,248,'#230513');
      oval(c,0,0,238,238,radial(c,0,0,240,[
        [0,'#ffecaf'],[.17,'#ffb25d'],[.31,'#ff502f'],[.54,'#ed1324'],
        [.76,'#a40022'],[.92,'#49031a'],[.967,'#d50820'],[1,'#ff7b51']]));
      for(let j=0;j<390;j++){
        const a=tau*rng(),inner=18+100*rng(),outer=151+74*rng();
        const bend=.065*Math.sin(a*7)+.043*rng(),wide=.005+rng()*.048;
        c.fillStyle=j%4===0?'#ffe784':j%3===0?'#410016':'#ff6238';
        c.globalAlpha=.05+rng()*.32;
        c.beginPath();c.moveTo(inner*Math.cos(a),inner*Math.sin(a));
        c.lineTo(.64*outer*Math.cos(a+bend),.64*outer*Math.sin(a+bend));
        c.lineTo(outer*Math.cos(a+bend*.55),outer*Math.sin(a+bend*.55));
        c.lineTo(.7*outer*Math.cos(a+bend+wide),.7*outer*Math.sin(a+bend+wide));c.closePath();c.fill();
      }
      c.globalAlpha=1;
      c.globalCompositeOperation='screen';
      glow(c,warm,0,97,209,127,.77);
      for(const [r,a,b,color,w] of [[243,0,tau,'#fc2f31',2.4],[233,.12,3.54,'#ffd092',3.3],[219,2.4,3.85,'#ff553e',2.2],[207,-.35,.61,'#ff9b57',2.4],[113,2.14,3.54,'#ff661b',2.2]])ring(c,0,0,r,r,a,b,color,w);
      for(let j=0;j<76;j++){
        const a=tau*rng(),r=122+rng()*110,k=.75+2.95*rng();
        oval(c,Math.cos(a)*r,Math.sin(a)*r,k,k*.68,'#ffb463ad',a);
      }
    });
  }
  function roseEye(c,s,e,x,y,far){
    if(!roseLens)roseLens=buildRoseLens();
    const u=smooth((s.bloom-.13)/.26),t=s.roseTime,light=s.light;
    const flare=smooth((s.bloom-.31)/.17)*(1-smooth((s.bloom-.48)/.25));
    const breathe=.68+.12*Math.sin(t*2.7)+.14*s.pulse;
    // Keep the pupil away from the hidden edges of the oblique lid.
    x=mix(e.x,x,.83)-(far?0:13);y=mix(e.y,y,.61)-(far?3:12);
    const r=(far?40:126)*(1+.024*Math.sin(t*2.6)+.084*flare);
    c.save();
    c.globalCompositeOperation='source-over';c.globalAlpha=u;
    c.fillStyle=ramp(c,0,450,0,620,[[0,'#170012'],[.51,'#090410'],[.89,'#300718'],[1,'#620c21']]);
    c.fill(e.opening);
    glow(c,red,x,y,r*1.82,145,.61*light);
    c.save();
    c.translate(x,y);c.rotate(far?.255:-.075);
    c.scale(r/248,(far?86:135)/248);
    c.drawImage(roseLens,-256,-256);
    c.save();
    c.rotate(t*.65);
    c.globalCompositeOperation='screen';
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      ring(c,0,0,225,225,a,a+.26+.16*Math.cos(t*2+i),'#ffbc74b3',3);
      star(c,226*Math.cos(a),226*Math.sin(a),6+i,1,.92*light);
    }
    c.restore();
    c.globalCompositeOperation='screen';
    glow(c,warm,0,7,160,262,light*(breathe+.46*flare));
    glow(c,pearl,0,0,69,240,light*(.28+flare*.45));
    c.globalCompositeOperation='source-over';
    c.save();
    c.scale((far?1.31:1)*(.94+.089*Math.sin(t*3.1)+.09*s.pulse),1);
    c.fillStyle='#ffec9c';c.fill(path('M0 -191 Q104 -1 0 195 Q-104 7 0 -191Z'));
    c.fillStyle='#190014';c.fill(path('M0 -178 C27 -93 88 0 0 181 C-94 1 -21 -86 0 -178Z'));
    c.fillStyle='#06000c';c.fill(path('M0 -158 Q78 0 0 168 Q-64 4 0 -158Z'));
    c.restore();
    c.restore();
    c.fillStyle='#18001957';c.fill(e.shadow);
    c.fillStyle='#19000fa5';c.fill(e.rim);
    c.globalCompositeOperation='screen';
    const hx=x+r*(.67-.065*s.lookX),hy=y-(far?15:23)-4*s.lookY;
    glow(c,red,hx,hy,r*.88,44,light*.74);
    glow(c,pearl,hx,hy,r*.32,18,light*.72);
    oval(c,hx,hy,far?4.7:11,far?3:5.7,'#ffead3',-.38);
    oval(c,hx-(far?6:18),hy+6,far?1.55:3.3,far?1.5:2,'#ffcb87',-.38);
    star(c,hx+2,hy,far?13:30,.69,.66*light);
    c.restore();
  }
  // Parametric thorn stems are evaluated in portrait coordinates. A thorn
  // only unfurls after the growing tip has reached its attachment point.
  const stems=[
    [[250,547,304,619,384,701,466,715],15,0,.40,[[.27,32],[.49,-26],[.74,46]]],
    [[463,714,594,662,725,763,873,639],12,.30,.68,[[.22,29],[.43,-27],[.56,28],[.78,-27],[.89,21]]],
    [[510,726,589,813,669,754,722,735],7,.56,.43,[[.36,29],[.62,-19]]],
    [[459,731,414,778,495,847,567,818],8,.48,.52,[[.41,31],[.73,-19]]],
    [[416,696,392,692,352,705,354,754],7,.30,.48,[[.51,20]]],
    [[1631,492,1614,585,1573,626,1455,643],10,.10,.62,[[.32,-23],[.55,-34],[.78,-17]]],
    [[1567,606,1565,651,1521,686,1492,665],6,.50,.46,[[.48,-17]]]
  ];
  function growStem(c,stem,phase,beat){
    const [[ax,ay,bx,by,cx,cy,dx,dy],width,delay,duration,spines]=stem;
    const length=smooth((phase-delay)/duration);
    if(length<=.002)return;
    const at=t=>{
      const u=1-t;
      const x=u*u*u*ax+3*u*u*t*bx+3*u*t*t*cx+t*t*t*dx;
      const y=u*u*u*ay+3*u*u*t*by+3*u*t*t*cy+t*t*t*dy;
      const vx=u*u*(bx-ax)+2*u*t*(cx-bx)+t*t*(dx-cx);
      const vy=u*u*(by-ay)+2*u*t*(cy-by)+t*t*(dy-cy);
      const a=Math.atan2(vy,vx);
      return {x,y,a,nx:-Math.sin(a),ny:Math.cos(a)};
    };
    const left=[],right=[];
    for(let i=0;i<=26;i++){
      const t=length*i/26,pt=at(t);
      const r=width*.55*(1-.5*t)*smooth((length-t)*5);
      left.push([pt.x+pt.nx*r,pt.y+pt.ny*r]);
      right.push([pt.x-pt.nx*r,pt.y-pt.ny*r]);
    }
    const ink='#100414';
    c.save();c.fillStyle=ink;
    c.beginPath();c.moveTo(...left[0]);
    for(const a of left)c.lineTo(...a);
    for(let i=right.length-1;i>=0;i--)c.lineTo(...right[i]);
    c.closePath();c.fill();
    c.beginPath();c.moveTo(...right[0]);
    for(const a of right)c.lineTo(...a);
    c.strokeStyle='rgba(255,66,79,'+(.34+beat*.38)+')';c.lineWidth=1.5;c.stroke();
    for(const [t,h] of spines){
      const size=smooth((length-t)*7);
      if(size<.01)continue;
      const pt=at(t);
      c.save();c.translate(pt.x,pt.y);c.rotate(pt.a);
      c.scale(size*Math.abs(h)/32,size*h/32);
      c.fillStyle=ink;c.fill(path('M-16 -1 C-4 3 6 14 9 35 C10 18 10 5 24 0Z'));
      c.fillStyle='#ff334c9a';c.fill(path('M8 31 Q4 11 -9 3 Q7 9 8 31Z'));
      c.restore();
    }
    c.restore();
  }
  // Rose cut from nested folds. Each layer opens around the same fixed calyx.
  const petals=[
    ['M-65 -20 C-67 -54 -53 -65 -21 -65 C-3 -86 32 -78 48 -54 Q74 -52 70 -18 C90 6 66 40 49 45 Q24 77 -7 67 Q-48 80 -55 46 C-80 34 -87 6 -65 -20Z',
     'M-65 -20 Q-57 -51 -23 -40 Q4 -56 21 -34 Q49 -53 68 -18 Q36 -30 20 -22 Q-28 -31 -65 -20Z'],
    ['M-67 -19 C-39 -26 -45 -57 -15 -63 C-8 -62 12 -46 21 -46 Q49 -49 63 -23 Q68 -10 52 11 Q23 19 6 35 Q-29 17 -54 24 Q-67 13 -67 -19Z',
     'M-44 -37 Q-8 -58 17 -40 Q34 -40 52 -33 Q31 -37 14 -33 Q-9 -48 -44 -37Z'],
    ['M-63 -16 Q-39 -18 -27 -36 Q6 -48 24 -32 Q43 -23 52 -26 C59 -1 35 36 4 41 Q-47 41 -63 -16Z',
     'M-53 -15 Q-23 -38 22 -32 C6 -28 -15 -21 -19 -2 Q-32 -18 -53 -15Z'],
    ['M-34 -12 C-35 -26 -18 -33 -7 -31 C11 -37 36 -20 36 -7 Q22 17 -14 23 Q-42 9 -34 -12Z',
     'M-32 -20 C-22 -33 17 -31 21 -15 Q1 -26 -6 -16 Q-18 -9 -6 -2 Q-24 -6 -21 -18Z'],
    ['M-5 6 Q6 5 5 -10 Q-6 -19 -11 -7 Q-13 -2 -5 1 Q-26 -3 -12 -18 C-3 -27 30 -14 24 4 Q10 15 -5 6Z',
     'M-2 2 Q11 -8 -5 -12 Q19 -14 13 -4 Q8 2 -2 2Z'],
    ['M-63 -5 C-38 -19 -17 3 24 17 Q0 32 -2 54 Q-39 60 -49 32 Q-61 24 -63 -5Z',
     'M-59 -6 C-43 -17 -14 8 21 17 Q-5 17 -29 2 Q-42 -5 -59 -6Z'],
    ['M53 -29 Q67 12 51 24 Q39 62 -16 58 Q-9 24 6 16 Q45 2 53 -29Z',
     'M54 -25 Q49 5 16 15 Q-4 26 -11 46 Q-6 21 8 14 Q46 -3 54 -25Z']
  ].map(([shape,lip])=>[path(shape),path(lip)]);
  function blackRose(c,amount,beat){
    if(amount<=.005)return;
    c.save();c.translate(464,723);c.rotate(-.27+.12*amount);
    c.scale(amount,amount*.94);
    const velvet=ramp(c,-12,-59,28,64,[[0,'#52021d'],[.47,'#140418'],[1,'#080311']]);
    const edge=ramp(c,-36,-46,25,38,[[0,'#9b062a'],[.47,'#ff334d'],[1,'#ac0728']]);
    for(let j=0;j<petals.length;j++){
      const [shape,lip]=petals[j];
      c.save();
      const f=1-(1-amount)*.23*(1+Math.cos(j*2.7));
      c.scale(f,f);c.rotate((1-amount)*.31*Math.sin(j));
      c.fillStyle=velvet;c.fill(shape);
      c.strokeStyle=j?'#970c34':'#130219';c.lineWidth=j?1.9:4;c.stroke(shape);
      c.fillStyle=edge;c.fill(lip);
      c.restore();
    }
    c.globalCompositeOperation='screen';
    glow(c,red,-5,-6,51,48,.48*beat);
    glow(c,rose,-12,-19,18,16,.47*beat);
    star(c,-14,-19,6+5*beat,.88,.72*beat);
    c.restore();
  }
  function roseMark(c,s,fire){
    const phase=clamp((s.bloom-.33)/.67);
    const beat=clamp(.65+.16*Math.cos(s.roseTime*3.4)+.19*s.pulse)*s.light;
    c.save();
    c.globalAlpha=fire;c.globalCompositeOperation='screen';
    glow(c,red,476,722,261,175,beat*.37);
    glow(c,rose,1524,622,166,98,beat*.38);
    c.fillStyle=ramp(c,0,85,0,890,[[0,'#d5052300'],[.33,'#f91a3970'],[.74,'#fa1539ad'],[1,'#ff774ab5']]);
    c.fill(path('M1007 826 Q1200 646 1103 83 Q1223 633 1007 826Z M1035 869 Q1321 776 1414 334 Q1335 776 1035 869Z M1187 884 Q1532 528 1429 61 Q1545 530 1187 884Z M159 563 Q277 978 753 994 Q268 998 159 563Z M212 409 Q498 223 520 45 Q487 237 212 409Z M1633 697 Q1816 550 1831 69 Q1836 535 1633 697Z'));
    c.restore();
    c.save();c.globalAlpha=smooth(phase*6);
    for(const stem of stems)growStem(c,stem,phase,beat);
    blackRose(c,smooth((phase-.22)/.61),beat);
    c.restore();
  }
  function roseLid(c,far,fall,q,night){
    // The upper lash pivots about two fixed canthi. At closure the lash
    // is tangent to the lower lid and covers the eye during the colour change.
    const x1=far?mix(1469,1507,q):mix(444,361,q);
    const y1=far?mix(507+fall*.8,592,q):mix(429+fall,730,q);
    const x2=far?mix(1558,1614,q):mix(814,716,q);
    const y2=far?mix(436+fall*.8,617,q):mix(397+fall,579,q);
    const corner=far?'M1454 600':'M277 522';
    const tip=far?' 1631 481':' 983 578';
    const lid=offset=>corner+' C'+x1+' '+(y1-offset)+' '+x2+' '+(y2-offset)+tip;
    c.save();
    c.fillStyle='#0b0209';
    c.fill(path(lid(0)+(far?' L1627 477 C1559 432 1469 499 1451 602Z':' L984 576 C814 389 444 421 273 520Z')));
    const tint=smooth(q*2.7);
    if(tint>0){
      c.globalAlpha=tint;
      const cover=far?' Q1550 382 1472 522Z':' C845 333 540 330 277 522Z';
      c.fillStyle=ramp(c,0,391,0,610,[[0,'#2c101e'],[.56,'#592334'],[1,'#371024']]);
      c.fill(path(lid(far?23:33)+cover));
      c.fillStyle='rgba(12,1,16,'+(.43*night)+')';
      c.fill(path(lid(far?23:33)+cover));
      c.strokeStyle='#ff636147';c.lineWidth=2;
      c.stroke(path(lid(far?31:47)));
    }
    c.restore();
  }
  function storyGaze(c,s) {
    const {lookX,lookY,t,pulse,light,focus,flash}=s;
    const bloom=s.bloom||0, night=smooth(bloom/.57);
    const blink=smooth((bloom-.03)/.25)*(1-smooth((bloom-.28)/.18));
    const fire=smooth((bloom-.32)/.21);
    const power=light*(.67+.12*Math.sin(1.48*t)+pulse*.29+focus*.13+flash*.33);
    c.save();
    c.drawImage(story.base,0,0);
    if(night>0){
      c.save();c.globalAlpha=night;
      c.fillStyle=ramp(c,0,0,0,1080,[[0,'#090316bb'],[.46,'#100415a1'],[.69,'#22041974'],[1,'#24011b94']]);
      c.fillRect(0,0,1920,1080);
      c.restore();
      if(fire>0)roseMark(c,s,fire);
    }
    for(const e of storyEyes){
      const f=e===storyEyes[1];
      const x=e.x+lookX*e.dx-(f?5:0)*lookY;
      const y=e.y+lookY*e.dy-(f?10:4)*lookX;
      c.save();
      c.fillStyle=bloom>=.39?'#140013':ramp(c,0,446,0,622,[[0,'#392332'],[.36,'#72535c'],[.7,'#d1a7aa'],[1,'#946b75']]);
      c.fill(e.opening);c.clip(e.opening);
      if(bloom<.39){
        c.save();
        c.translate(x,y); c.rotate(e.angle); c.scale(e.rx/192,e.ry/192);
        c.drawImage(story.iris,-200,-200);
        c.globalCompositeOperation='screen';
        glow(c,rose,0,47,218,122,power*.48);
        c.globalCompositeOperation='source-over';
        const size=19+1.6*Math.sin(t*2.35)+1.2*pulse+3*focus;
        oval(c,-4,0,f?size*1.35:size,size*1.18,'#130109');
        c.restore();
        c.fillStyle='#26000d86'; c.fill(e.shadow);
        c.fillStyle='#19010c8a'; c.fill(e.rim);
        c.globalCompositeOperation='screen';
        const hx=x+e.rx*(.65-.1*lookX), hy=y-(f?17:24)-5*lookY;
        glow(c,red,hx,hy,e.rx*.8,47,.64*power);
        glow(c,pearl,hx,hy,e.rx*.26,17,.4*power);
        oval(c,hx,hy,f?4:11,f?3:5,'#ffb9b1',-.28);
        oval(c,hx-(f?5:17),hy+6,f?1.4:3,f?1.5:2.5,'#f77a76');
      }

      if(bloom>.13)roseEye(c,s,e,x,y,f);
      // The upper lid follows the gaze while its corners stay fixed.
      c.restore();
      const fall=Math.max(0,4.8+4.8*Math.sin(t*1.52)+focus*(24-23*fire)+lookY*5);
      roseLid(c,f,fall,blink,night);
      c.save();
      c.globalCompositeOperation='screen';
      glow(c,red,x,y+34,e.rx*1.6,111,.35*power);
      glow(c,red,x,y+43,e.rx*2.48,19,.17*power);
      if(fire>0){
        const hot=fire*light*(.76+.18*pulse+.12*Math.sin(2.6*s.roseTime));
        const k=1-smooth((bloom-.47)/.22);
        glow(c,red,x,y+16,e.rx*2.36,180,hot*.61);
        glow(c,rose,x,y-9,e.rx*3.4,11,hot*(.12+.6*k));
        glow(c,pearl,x,y-8,e.rx*3.3,3,hot*.72*k);
      }
      c.restore();
    }
    c.globalCompositeOperation='screen';
    glow(c,rose,609+35*Math.sin(.93*t),81,738,355,.23*power);
    glow(c,rose,1281+20*Math.sin(.56*t),189,526,677,.19*power);
    glow(c,red,147,748,613,757,.36*power);
    glow(c,red,1789,794,499,732,.33*power);
    glow(c,rose,920,1125,998,476,.28*power);
    c.restore();
  }
  // Facing Demons. The geometry is at the same camera angle as the original
  // portrait. The pupil and the shadow from the fringe move independently.
  const plumLight=cloud('233,56,152'),leafLight=cloud('172,233,85');
  const demonEyes=[
    {
      x:721,y:546,rx:41,ry:68,dx:127,dy:33,tilt:-.022,
      outline:path('M243 452 Q380 393 659 404 Q824 411 1006 454 C1024 486 1026 582 1003 637 Q771 682 497 663 Q288 656 264 557Z'),
      opening:path('M267 468 Q510 408 744 440 Q889 453 994 476 Q1019 558 996 624 Q773 657 528 644 C361 637 291 598 267 468Z'),
      upper:path('M255 456 Q494 390 746 430 L1006 461 L1002 528 Q644 429 278 530Z')
    },
    {
      x:1535,y:535,rx:19,ry:56,dx:29,dy:26,tilt:.16,
      outline:path('M1444 650 Q1431 555 1463 457 Q1552 407 1640 414 Q1647 543 1600 619 Q1535 655 1444 650Z'),
      opening:path('M1451 632 Q1442 557 1473 476 Q1555 436 1629 439 Q1634 541 1593 604 Q1520 636 1451 632Z'),
      upper:path('M1457 515 Q1539 478 1638 489 L1641 411 L1457 450Z')
    }
  ];
  const faceShadow=path('M241 419 Q512 380 712 0 L755 22 Q785 248 1006 335 L1131 470 Q1139 579 1105 687 Q754 711 536 682 Q338 675 269 611Z M1439 651 Q1455 546 1466 366 L1500 310 L1580 271 L1520 256 L1537 208 L1606 194 L1685 337 Q1625 513 1588 625 Q1517 661 1439 651Z');
  const shineLines=path('M204 335 Q447 276 535 83 Q444 289 204 335Z M247 414 Q485 403 630 118 Q484 420 247 414Z M762 49 Q946 311 1247 400 Q927 318 762 49Z M1083 242 Q1259 343 1523 296 Q1281 358 1083 242Z M1026 813 Q1157 666 1133 465 Q1164 656 1026 813Z M1210 877 Q1446 636 1454 361 Q1447 669 1210 877Z M1646 797 Q1753 637 1702 363 Q1765 621 1646 797Z M200 730 Q332 954 667 990 Q337 964 200 730Z');
  let demons;
  function buildDemons(art) {
    const base=buffer(1920,1080,c=>{
      paintFace(c,art);
      const ink=(color,svg)=>{c.fillStyle=color;c.fill(path(svg));};
      const plum='#230929';
      // Violet hair, the lit planes of the cheeks and the shadow of the bangs.
      c.fillStyle=ramp(c,0,20,0,1080,[[0,'#2a052cc9'],[.45,'#640852d6'],[.77,'#460c4bf0'],[1,'#26072ce5']]);
      c.fillRect(0,0,1920,1080);
      const skin=path('M247 428 Q444 328 566 174 L668 0 H836 L1098 413 Q1218 382 1431 347 L1560 91 Q1684 207 1675 359 Q1627 471 1587 652 Q1634 777 1627 896 '+profileEdge+'H493 Q410 1047 315 968 Q614 1021 751 994 Q496 963 340 845 Q255 684 247 428Z');
      c.save();c.clip(skin);
      c.fillStyle=ramp(c,0,54,0,1073,[
        [0,'#8e4782'],[.32,'#bc6aa3'],[.48,'#d789b7'],[.64,'#f3a5c7'],[.83,'#ffb6d4'],[1,'#ee91bc']]);
      c.fillRect(0,0,1920,1080);
      const soft=(x,y,w,h,inner,mid,outer)=>{
        c.save();c.translate(x,y);c.scale(w,h);
        c.fillStyle=radial(c,0,0,1,[[0,inner],[.56,mid],[1,outer]]);c.fillRect(-1,-1,2,2);
        c.restore();
      };
      soft(640,478,556,346,'#430b47de','#70225589','#8b315f00');
      soft(1562,511,198,293,'#640b50d7','#65194689','#44083500');
      ink('#6c24595c','M230 333 L641 35 L777 61 Q652 308 291 477 Q277 647 370 878 L228 718Z M743 37 Q784 243 1083 509 L1114 652 L998 860 Q1195 730 1244 582 L1151 863 Q1325 776 1438 427 L1545 143 L996 0Z M1612 127 Q1670 434 1548 666 Q1580 798 1668 896 L1731 423Z');
      ink('#8b33644d','M264 553 Q393 651 597 639 L1014 598 Q975 674 901 695 Q822 686 536 714 Q368 723 282 657Z M1429 640 L1626 573 Q1624 644 1514 687 L1492 703Z');
      // Keep the entire complexion pink. Add a stronger blush just below each eye.
      soft(448,732,300,146,'#ff426aaf','#ff407480','#ff356c00');
      soft(1578,706,172,140,'#ff3e77b3','#fa327159','#f02a5b00');
      ink('#ff497453','M253 626 Q391 666 567 663 Q605 694 590 780 Q430 796 291 768Z M1519 656 Q1559 637 1621 617 L1632 731 Q1586 753 1529 746Z');
      for(const [x,y,n] of [[343,702,9],[1543,686,4]]){
        for(let i=0;i<n;i++){
          const a=x+i*(n===4?15:24),b=y+7*Math.sin(i*1.35);
          c.strokeStyle='#c0275b57'; c.lineWidth=3.5;
          c.beginPath();c.moveTo(a,b);c.lineTo(a-12,b+30+6*Math.cos(i));c.stroke();
        }
      }
      soft(1165,909,547,385,'#ffe2e637','#ffc5da19','#ffcad400');
      c.restore();
      const hair=ramp(c,0,0,246,918,[[0,'#370832'],[.24,'#750e54'],[.61,'#570a50'],[1,'#2e092f']]);
      const strand=svg=>{const p=path(svg);c.strokeStyle='#1d0827';c.lineWidth=10;c.stroke(p);c.fillStyle=hair;c.fill(p);};
      // Swept forelock and pointed ends, with the original side part visible.
      strand('M498 -30 Q431 197 221 333 Q335 321 426 223 Q333 362 157 415 C415 462 617 231 727 -41Z');
      strand('M705 -26 C858 127 1016 383 1132 468 Q1157 675 1020 818 Q1175 732 1240 549 C1200 751 1131 827 1066 858 Q1277 799 1376 586 Q1343 730 1204 875 Q1451 677 1465 365 Q1540 209 1550 -38Z');
      strand('M1522 -31 Q1559 166 1690 338 Q1682 192 1667 120 L1780 -30Z');
      strand('M720 -58 C783 246 1008 391 1262 400 Q1116 341 1026 197 Q1304 427 1580 274 Q1483 271 1422 209 Q1581 247 1710 108 C1485 203 1395 -37 1267 -62Z');
      ink('#2e062e8f','M457 273 Q402 363 227 414 Q482 406 637 149 Q468 360 311 375Z M1007 174 Q1218 347 1576 273 Q1305 417 1007 174Z M749 3 C848 242 1038 350 1251 397 Q983 409 800 164Z M1109 784 Q1203 692 1237 540 Q1192 661 1109 731Z M1166 814 Q1362 679 1428 414 Q1405 660 1166 814Z');
      ink('#b8297583','M277 299 Q360 271 455 148 L400 251 L426 228 Q393 279 277 299Z M434 292 Q518 242 560 173 L544 220 L580 177 Q533 269 434 292Z M902 139 Q989 208 1063 238 L1023 206 L1090 234 Q1047 190 990 166 L1014 195Z M1117 197 Q1195 217 1264 209 L1242 202 Q1282 211 1357 195 Q1221 251 1117 197Z M1386 202 Q1463 206 1511 170 Q1465 215 1386 202Z M1152 462 Q1147 541 1126 601 Q1152 563 1158 496Z M1294 698 Q1377 570 1399 395 Q1393 598 1294 698Z');
      ink('#fe62a04c','M351 381 Q528 336 687 42 Q572 310 351 381Z M919 277 Q1012 362 1220 390 Q1034 377 919 277Z M1164 294 Q1382 367 1568 274 Q1393 380 1164 294Z M1027 814 Q1147 668 1132 468 Q1164 652 1027 814Z M1212 868 Q1423 685 1457 394 Q1437 699 1212 868Z');
      ink(plum,'M239 431 Q239 689 338 851 Q489 977 762 995 Q500 961 344 840 Q263 713 248 423Z M1636 898 Q1641 768 1593 656 Q1617 526 1676 355 Q1610 502 1583 655 Q1629 784 1627 896Z');
      softProfile(c,true);
      ink('#2a082d','M210 322 Q398 326 508 237 Q421 330 235 348Z M261 408 Q465 416 595 238 Q463 416 261 408Z');
      ink('#ed40862f','M191 702 Q344 948 710 992 Q346 988 191 702Z M1723 697 Q1853 484 1838 127 Q1885 436 1723 697Z');
      // Deep green lining and yellow-green rim, in the corners of the close-up.
      ink('#18091de3','M0 0 H491 C138 151 107 392 223 765 Q274 947 532 1080 H0Z M1694 -8 H1930 V1080 H1687 Q1852 668 1789 305 Q1771 141 1694 -8Z');
      ink(ramp(c,0,0,0,1080,[[0,'#89c537'],[.21,'#558432'],[.54,'#334d22'],[.8,'#42672a'],[1,'#151326']]),
        'M0 0 H439 C101 172 64 508 219 855 Q300 988 411 1080 H0Z M1731 0 H1920 V1080 H1727 Q1836 851 1827 550 Q1849 278 1731 0Z');
      ink('#13201ed2','M318 0 C129 116 38 331 103 586 Q92 190 437 0Z M48 591 Q173 911 398 1080 Q125 1014 48 591Z M1763 0 Q1901 386 1787 947 Q1981 504 1763 0Z');
      ink('#9bda4c','M450 0 Q46 267 202 818 Q0 235 403 0Z M1730 0 Q1921 554 1743 1047 Q1957 645 1767 0Z');
      ink('#9bd94270','M0 135 L170 12 Q43 132 0 342Z M0 703 Q100 932 313 1080 H205 Q96 978 0 703Z M1920 429 Q1902 845 1772 1080 Q1901 921 1920 429Z');
      // Flat, heavy lids. Their almost horizontal line is the main difference
      // from StoryFell's winged lashes and the round eyes of the base drawing.
      ink('#2b092a','M458 341 Q643 299 974 407 Q655 315 458 341Z M1471 414 Q1581 353 1658 366 Q1579 342 1471 414Z');
      ink('#1c0725','M328 344 Q556 259 1004 386 Q577 219 328 344Z M1478 394 Q1581 304 1683 301 Q1562 280 1478 394Z');
      for(const e of demonEyes){c.fillStyle='#1f0726';c.fill(e.outline);}
      ink('#200722','M211 416 Q320 451 399 419 L278 492 Q245 452 211 416Z M1617 419 Q1653 407 1682 375 Q1656 433 1626 463Z');
      ink('#7c205376','M418 651 Q692 709 989 636 Q849 719 418 651Z M1456 639 Q1539 651 1598 607 Q1538 669 1456 639Z');
      ink('#ffd8e59e','M545 684 Q739 710 943 656 Q769 716 545 684Z M1488 660 Q1554 653 1578 635 Q1554 660 1488 660Z');
      c.fillStyle=radial(c,939,545,1152,[[0,'#1f082400'],[.51,'#2005270d'],[1,'#10051d80']]);c.fillRect(0,0,1920,1080);
    });
    const pupil=buffer(176,228,c=>{
      c.translate(88,114);
      oval(c,0,0,55,94,'#520425');
      oval(c,0,0,50,89,ramp(c,0,-94,0,94,[[0,'#780025'],[.36,'#df002e'],[.62,'#ff1545'],[1,'#ff796b']]));
      c.globalCompositeOperation='screen';
      glow(c,rose,0,36,77,74,.68);
      ring(c,0,0,44,82,.35,2.4,'#ffadb2c4',2.4);
      oval(c,15,-32,7.3,12,'#ffc4c7',.3);
      oval(c,27,-16,3,4,'#ffd3c8');
    });
    return {base,pupil};
  }
  function demonGaze(c,s){
    if(!demons)demons=buildDemons(artwork);
    const {t,lookX,lookY,pulse,light,flash,focus}=s;
    const power=light*(.74+.11*Math.sin(t*1.61)+.15*pulse+.24*flash);
    const shade=s.shade||0;
    c.drawImage(demons.base,0,0);
    // The pupils stay visible as the shadow moves down the cheeks.
    if(shade>.001){
      const edge=355+shade*382;
      c.save();
      c.globalAlpha=shade;
      c.fillStyle=ramp(c,0,100,0,edge,[[0,'#1b042500'],[.17,'#25062011'],[.41,'#19011f97'],[.79,'#210524fe'],[.915,'#290622dc'],[1,'#3b0a3615']]);
      c.fill(faceShadow);
      c.fillStyle=ramp(c,0,300,0,edge+76,[[0,'#23012300'],[.58,'#24052671'],[.82,'#29021d37'],[1,'#39042c00']]);
      c.fillRect(0,300,1920,edge+76-300);
      c.restore();
    }
    for(const [index,e] of demonEyes.entries()){
      const f=index===1;
      const x=e.x+lookX*e.dx-(f?3:0)*lookY;
      const y=e.y+lookY*e.dy-(f?7:-5)*lookX;
      const size=1+.025*Math.sin(t*2.7)+.032*pulse-.086*shade+.015*focus;
      c.save();
      c.clip(e.opening);
      c.fillStyle=ramp(c,0,414,0,660,[[0,'#915581'],[.25,'#d798cb'],[.68,'#ffe0ed'],[1,'#f3bfdc']]);c.fill(e.opening);
      c.fillStyle='#74266740';c.fill(e.upper);
      c.globalAlpha=shade;
      c.fillStyle=ramp(c,0,411,0,666,[[0,'#13051e'],[.61,'#220622'],[1,'#330925']]);c.fill(e.opening);
      c.globalAlpha=1;
      c.globalCompositeOperation='screen';
      glow(c,red,x,y,e.rx*5.2,e.ry*2.9,(.41+.30*shade)*power);
      c.globalCompositeOperation='source-over';
      c.save();c.translate(x,y);c.rotate(e.tilt);
      c.scale(e.rx*size/55,e.ry*size/94);
      c.drawImage(demons.pupil,-88,-114);
      c.restore();
      c.globalCompositeOperation='screen';
      glow(c,red,x,y,e.rx*3.1,e.ry*2,(.33+.52*shade)*power);
      c.restore();
      c.save();c.strokeStyle='#200624';c.lineWidth=2.3;c.stroke(e.opening);c.restore();
      c.save();
      c.globalCompositeOperation='screen';
      glow(c,red,x,y,e.rx*6.4,e.ry*2.2,(.21+.53*shade)*power);
      glow(c,red,x,y-9,f?164:383,14,(.08+.68*shade)*power);
      glow(c,rose,x,y-9,f?85:225,3.8,(.1+.75*shade)*power);
      c.restore();
    }
    c.save();c.globalCompositeOperation='screen';
    glow(c,plumLight,844+94*Math.sin(t*.68),0,1004,412,.26*power);
    const h=443+320*Math.cos(t*.7)+lookX*61;
    c.fillStyle=ramp(c,0,h-328,0,h+339,[[0,'#ac3b8c2c'],[.54,'#fe6e9a99'],[1,'#bf338637']]);
    c.globalAlpha=clamp(.65*power);c.fill(shineLines);c.globalAlpha=1;
    glow(c,plumLight,289,716,473,536,.14*power);
    glow(c,leafLight,63,266+58*Math.sin(.63*t),326,787,.26*power);
    glow(c,leafLight,1851,323+58*Math.cos(.58*t),259,759,.21*power);
    glow(c,red,974,1180,1110,407,(.26+.26*shade)*power);
    c.restore();
  }
  let plate, highlights, horizon, story, reveal, artwork, forms;
  function init(art,pair) {
    forms=pair;
    artwork=art;
    story=buildStory(art);
    buildLens(eclipse);
    for(const eye of eyes) buildEye(eye,art);
    plate=buffer(1920,1080,c=>{
      c.drawImage(art,0,0);
      originalProfile(c);
      // Twilight tint in the shadows, reflected crimson from below.
      c.fillStyle=ramp(c,0,0,0,1080,[[0,'#09061677'],[.4,'#0f00132a'],[.84,'#36081e23'],[1,'#eb162c32']]);
      c.fillRect(0,0,1920,1080);
      c.globalCompositeOperation='screen';
      glow(c,red,238,774,615,656,.14);
      glow(c,red,1103,1003,819,400,.23);
      glow(c,red,1773,701,393,553,.16);
      c.globalCompositeOperation='source-over';
      c.fillStyle=radial(c,962,529,1072,[[0,'#06031300'],[.53,'#08031409'],[1,'#0603138e']]);
      c.fillRect(0,0,1920,1080);
    });
    highlights=buffer(1920,1080,c=>{
      c.globalCompositeOperation='screen';
      c.strokeStyle=ramp(c,0,1080,0,0,[[0,'#ff365a6a'],[.28,'#ff1929c7'],[.47,'#eb214248'],[.73,'#fb363337'],[1,'#ff231200']]);
      c.lineCap='round';
      c.shadowColor='#ff0929'; c.shadowBlur=14;
      for(const [p,w] of filaments) {c.lineWidth=w; c.stroke(p);}
      c.shadowBlur=0;
      glow(c,rose,1004,825,139,112,.18);
      glow(c,rose,1195,875,155,96,.16);
      glow(c,red,726,986,304,139,.24);
      glow(c,rose,160,913,182,408,.12);
    });
    horizon=buffer(800,450,(c,w,h)=>{
      c.scale(1,.5625);
      c.fillStyle=radial(c,400,400,560,[[0,'#06000d00'],[.51,'#09000e02'],[.82,'#07000e46'],[1,'#03000bc9']]);
      c.fillRect(0,0,w,800);
    });
  }
  function eye(c,e,s) {
    const {t,lookX,lookY,dark,pulse,flash,light,focus}=s;
    const r=e.radius, f=e.far;
    const ox=e.x+(f?21:88)*lookX-(f?7:0)*lookY;
    const oy=e.y+(f?38:39)*lookY;
    const zoom=1+.016*Math.sin(1.7*t)+.021*pulse-.12*dark-.06*flash;
    const power=light*(.72+.18*Math.sin(t*1.52)+.34*pulse+.65*dark+.33*focus+flash);
    const [bx,by]=e.box;
    c.drawImage(e.white,bx,by);
    c.save();
    c.globalAlpha=dark; c.drawImage(e.void,bx,by); c.globalAlpha=1;
    if(dark>.001) {
      c.lineWidth=3.5; c.strokeStyle='rgba(49,4,19,'+dark+')'; c.stroke(e.socket);
      c.lineWidth=1.35; c.strokeStyle='rgba(226,30,51,'+(.61*dark)+')'; c.stroke(e.socket);
    }
    c.clip(e.socket);
    c.globalCompositeOperation='screen';
    glow(c,red,ox,oy,r*2.7,f?186:234,.45*power);
    c.globalCompositeOperation='source-over';
    c.translate(ox,oy); c.scale(zoom,zoom);
    c.drawImage(e.tint,-128,-166);
    c.globalCompositeOperation='screen';
    glow(c,red,0,35,r*.98,f?83:122,.28*power);
    c.globalCompositeOperation='source-over';
    const pupil=1.03+.048*Math.sin(t*2.5)+.07*pulse+.19*dark+.11*focus;
    oval(c,e.px,e.py,e.pupilX*pupil,e.pupilY*pupil,'#090009',e.slant);
    if(dark>.001) darkLens(c,e,s,dark);
    const hx=e.sparkX-(f?3:7)*lookX, hy=e.sparkY-4*lookY-(f?5:12)*dark;
    c.globalAlpha=1-.42*dark;
    c.globalCompositeOperation='screen';
    glow(c,red,hx,hy,r*.99,f?62:93,power*.65);
    glow(c,pearl,hx,hy,r*.44,f?18:28,.45*power);
    oval(c,hx,hy,f?7:17,f?4:8,'#ff8885',f?-.82:-.33);
    oval(c,hx-2,hy-2,f?4:9,f?2:4.7,'#ffead9',f?-.82:-.33);
    oval(c,hx-r*.29,hy+(f?11:15),f?1.9:3.7,f?2.2:3.8,'#ff989d');
    oval(c,e.px-r*.38,e.py+(f?24:46),f?2.1:4.3,f?2.7:5.2,'#ff6342');
    c.restore();
    const x=ox+zoom*hx,y=oy+zoom*hy;
    const gleam=(.75+.25*Math.sin(t*1.9+1))*(.5+power*.51)*(1-.4*dark);
    c.save(); c.globalCompositeOperation='screen';
    glow(c,red,x,y,r*3.1,f?114:171,.20*power);
    glow(c,red,x,y,r*3.2,f?8:13,.36*power);
    glow(c,warm,x,y,r*2.6,f?2:3.4,.56*power);
    star(c,x,y,(f?28:56)*gleam,.49,power*.66);
    glow(c,red,ox,oy+(f?121:171),r*1.87,f?86:135,power*.17);
    c.restore();
  }

  function storyWeight(s) {
    if(s.form>0 && s.iris!=='forms')return smooth(s.form);
    return smooth((s.iris==='storyfell'?s.blend:0)+(s.previous==='storyfell'?1-s.blend:0));
  }
  // Use one screen-space front on both passes so clicking again halfway
  // simply retraces the reveal, even on a portrait-oriented screen.
  function sweepX(s,u,y) {
    const span=s.frameWidth/2+.21*s.frameHeight+48;
    return s.centerX+(2*u-1)*span+.42*(s.centerY-y);
  }
  function sweep(c,s,u,paint) {
    const top=sweepX(s,u,0),bottom=sweepX(s,u,1080);
    c.save();
    c.clip(path('M-1500 0 H'+top+' L'+bottom+' 1080 H-1500Z'));
    paint();
    c.restore();
    const a=clamp(2.4*Math.sin(u*Math.PI))*s.light;
    if(a<=.001)return;
    c.save();
    c.translate(sweepX(s,u,s.centerY),s.centerY);
    c.rotate(Math.atan(.42));
    c.globalCompositeOperation='screen';
    glow(c,plumLight,-25,0,175,1410,.57*a);
    glow(c,red,16,0,91,1170,.65*a);
    glow(c,pearl,0,0,10,1530,.88*a);
    c.globalAlpha=clamp(.94*a);
    c.fillStyle='#ffe0e4';
    c.fillRect(-1.3,-1220,2.6,2440);
    for(let i=0;i<22;i++){
      const phase=(i*.618034+u*.44)%1;
      const y=s.frameHeight*1.35*(phase-.5);
      const k=.5+.5*Math.sin(i*28.73);
      const x=(i%4===0?1:-1)*(6+83*k*k);
      const length=11+68*(1-k);
      c.globalAlpha=clamp(a*(.45+.28*Math.cos(i*13.2+u*5)));
      c.fillStyle=i%3===0?'#ffd9b6':'#ff538c';
      c.beginPath();c.moveTo(x,y-length);c.lineTo(x+2.6,y);
      c.lineTo(x,y+length*.52);c.lineTo(x-1.6,y);c.closePath();c.fill();
      if(i%5===0)star(c,x,y,12+9*k,1.8,.93);
    }
    c.restore();
  }
  // A diagonal wipe keeps the two expressions from ever showing through
  // each other. Only allocate the extra surface on the first transition.
  function revealNext(c,s,weight,temporary=false) {
    if(!reveal){
      const layer=document.createElement('canvas');
      layer.width=1920; layer.height=1080;
      reveal=layer.getContext('2d',{alpha:false});
    }
    drawPortrait(reveal,s,temporary?'storyfell':s.iris);
    if(temporary){
      sweep(c,s,weight,()=>c.drawImage(reveal.canvas,0,0));
      return;
    }
    const x=mix(-320,2240,weight);
    c.save();
    c.clip(path('M0 0 H'+(x+264)+' L'+(x-264)+' 1080 H0Z'));
    c.drawImage(reveal.canvas,0,0);
    c.restore();
    c.save();
    c.translate(x,540); c.rotate(.4547);
    c.globalCompositeOperation='screen';
    const fade=clamp(Math.sin(weight*Math.PI)*2.1);
    glow(c,red,0,0,139,1120,fade*s.light*.85);
    glow(c,rose,0,0,12,1010,fade*s.light*.78);
    c.fillStyle='rgba(255,172,166,'+(.82*fade)+')';
    c.fillRect(-1,-708,2,1416);
    c.restore();
  }
  function render(c,s) {
    if(s.form>0 && s.iris!=='forms'){
      if(s.form>=1){drawPortrait(c,s,'storyfell');return;}
      drawPortrait(c,s,s.iris);
      revealNext(c,s,smooth(s.form),true);
      return;
    }
    drawPortrait(c,s,s.previous||s.iris);
    if(s.previous) revealNext(c,s,smooth(s.blend));
  }
  // A pair of user-provided portraits shares one position, scaled to fit the
  // visible monitor. Reveal the second pose with a reversible sweep.
  function formBox(img,s) {
    const k=Math.min(s.frameWidth*.94/img.naturalWidth,s.frameHeight*.92/img.naturalHeight);
    const w=img.naturalWidth*k, h=img.naturalHeight*k;
    return {x:s.centerX-w/2+s.lookX*9, y:s.centerY+s.frameHeight*.46-h+3*Math.sin(s.t*1.7), w,h};
  }
  function drawForms(c,s) {
    const u=smooth(s.form);
    function paint(image) {
      const box=formBox(image,s);
      c.fillStyle=ramp(c,0,0,0,1080,[[0,'#0f0a19'],[.55,'#1c112a'],[1,'#0b0611']]);
      c.fillRect(0,0,1920,1080);
      c.save();c.globalCompositeOperation='screen';
      glow(c,plumLight,s.centerX-89,s.centerY-45,530,679,.46*s.light);
      glow(c,rose,s.centerX+135,s.centerY+243,484,244,.23*s.light);
      c.restore();
      c.drawImage(image,box.x,box.y,box.w,box.h);
    }
    if(u<=0 || u>=1){paint(forms[u>=1?1:0]);return;}
    paint(forms[0]);
    sweep(c,s,u,()=>paint(forms[1]));
  }
  function formEye(x,y,s) {
    const box=formBox(forms[0],s);
    const rx=Math.max(22,box.w*.055),ry=Math.max(17,box.h*.026);
    return window.CHARA.forms.eyes.some(([u,v])=>
      ((x-box.x-u*box.w)/rx)**2+((y-box.y-v*box.h)/ry)**2<=1);
  }
  function drawPortrait(c,s,mode) {
    if(mode==='forms' && forms){drawForms(c,s);return;}
    if(mode==='storyfell') {storyGaze(c,s);return;}
    if(mode==='demons') {demonGaze(c,s);return;}
    s={...s,iris:mode,dark:+(mode!=='natural')};
    const {t,dark,light,flash,pulse,lookX}=s;
    c.drawImage(plate,0,0);
    if(dark>.001) {
      c.fillStyle='rgba(10,1,17,'+(.43*dark)+')'; c.fillRect(0,0,1920,1080);
    }
    for (const e of eyes) eye(c,e,s);
    c.save(); c.globalCompositeOperation='screen';
    c.globalAlpha=clamp((.59+.19*Math.sin(t*.92)+.14*pulse+.45*dark+.55*flash)*light);
    c.drawImage(highlights,0,0);
    c.globalAlpha=1;
    const h=690+235*Math.sin(.63*t)+lookX*58;
    c.strokeStyle=ramp(c,0,h-205,0,h+185,[[0,'#ff273700'],[.45,'#ff65427f'],[.57,'#ff8864a0'],[1,'#ff011200']]);
    c.globalAlpha=clamp(light*(.47+.4*dark+.28*pulse));
    for(const [p,w,phase] of filaments) {
      c.lineWidth=w*.53*(1+.34*Math.sin(1.57*t+phase)); c.stroke(p);
    }
    c.globalAlpha=1;
    glow(c,red,822+216*Math.cos(.53*t),1140,1032,373,light*(.42+.064*pulse+.16*dark+.25*flash));
    glow(c,rose,1778,1213,483,611,light*(.24+.055*Math.sin(.6*t)+.24*dark));
    glow(c,red,64,726+43*Math.sin(.67*t),339,913,light*(.28+.18*dark));
    c.restore();
  }
  function vignette(c,w,h) { c.drawImage(horizon,0,0,w,h); }
  function onEye(c,x,y,s) {
    if(s.iris==='forms' && forms)return formEye(x,y,s);
    let mode=s.iris;
    if(s.form>0 && x<sweepX(s,smooth(s.form),y))mode='storyfell';
    else if(s.previous && x>mix(-320,2240,smooth(s.blend))+(540-y)*528/1080)mode=s.previous;
    const visible=mode==='storyfell'?storyEyes:mode==='demons'?demonEyes:eyes;
    c.save(); c.setTransform(1,0,0,1,0,0);
    const hit=visible.some(e=>c.isPointInPath(e.outline||e.opening||e.socket,x,y));
    c.restore();return hit;
  }
  return {init,render,vignette,onEye,storyWeight,tau,glow,red,rose,warm,pearl,heart,star,clamp,smooth,mix,random,buffer,ramp};
})();
