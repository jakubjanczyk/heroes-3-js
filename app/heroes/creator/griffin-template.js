// Each character is one pixel on a 64 x 64 grid. Spaces are transparent, top skips empty rows.
export const palette = {
  0: '270a06',
  1: '150d1a',
  2: '431306',
  3: '381710',
  4: '211b2e',
  5: '561d0b',
  6: '6b240d',
  7: '2f2c45',
  8: '512f23',
  9: '66361f',
  a: '81300f',
  b: '3e3d5b',
  c: '774328',
  d: '934411',
  e: '6a493c',
  f: '9f3a17',
  g: 'a94c0f',
  h: '844f35',
  i: '4e4f71',
  j: 'b85917',
  k: 'c04c1d',
  l: '895d46',
  m: 'c96902',
  n: '9d5f3a',
  o: '63678a',
  p: 'bf7125',
  q: 'd5621f',
  r: '836e66',
  s: '9d6f52',
  t: 'ad6e49',
  u: 'e78202',
  v: 'dc791d',
  w: 'ba7c51',
  x: 'ec7725',
  y: '9f7f6f',
  z: 'fb9e04',
  A: 'd98e36',
  B: 'b48565',
  C: 'f58c28',
  D: 'cc8a63',
  E: 'cc9a53',
  F: 'aa9285',
  G: 'fdaf1e',
  H: 'fc9f30',
  I: 'e7a445',
  J: 'c89877',
  K: 'fdb03f',
  L: 'bea18f',
  M: 'e1a176',
  N: 'ebb463',
  O: 'fec04e',
  P: 'd6ad8e',
  Q: 'fecb65',
  R: 'f1b78a',
  S: 'debea4',
  T: 'feda7c',
  U: 'fdcea2',
  V: 'f2d1b2',
  W: 'eeddce',
  X: 'ffe1bd',
  Y: 'fff0d4',
  Z: 'fffcf0'
}

export const standing = {
  top: 3,
  rows: `         0
    1b   a6                                               1
    17i  2j6                                             47  1
     1bi405Ah                                           8e1 b4
  4b 17bob16vEe                                        cp41ib1
  1bo417bbb16kKR9                                    8Nj3iob4
   4ioo7147712aqOs0                                5BOk3bi741
   17bioob41kqa5dxQB9                             cTvf2477411b
    17bbbib45qqf65kvQds5                        9nKk55f614ioi4
  441147774412afa5ggfkjNB5                    lwOff2aff3bib771
  1bio7411115xqfa2aqf5jjANc                  hTx6ak6fa0777741
   4bioooob715qqkf62a66qgjIR9               JKqa6f525a61441141
   147bbbb774102af62aka2aKvKT9            5wOkak225aff547biob1
    11477b7741qqkfa55kk6aaxCKM            wKj6f2af5aa347bbb71
   47411111111aqqkgf5055dqfqxI           5Hq6a26f25a21477741
   17ioooiib74103aa650kka2aavg           gka652655af6111111
    17bbiiib77740jqkf62aga2ag2        8r0fe5526a2550147bioi7
     147biib74111aqqf665252fd       e  MWyPFe3205aa11777bb4
       111117b77410aggf56g6aq       lLyyRUYXYZr26601441111
      1477booib1445qqf5a525av        hRUURBXZYYW32444bb741
       47ooob417771025kfa6f6Hc     8yrrPMth3hSXRh04771441
        111147bbb11afqkk22a5qE      hMDtwSYSj69mIB17b74
         147bii71443dqa5f5kaaKl     8yURwSXYSNuzzOl14bb1
         47bi7147711102kga2f6kN    yVRMMPPVUDdgddmm7111
          11147bb4443aaxk52qkaxw   3DPXMMVMwh880066771
     6a5a  147ii17713a022fa26faKh 3MwVsXUMwwth81431141
    52akfk  17417b14410afqa66dafKc 3wtwVRXUMRtw14471
   5dqqkffa   17i747715f22ff65qkfCdlnUDtVJXYMUDB4444
  0ffafa56a0  bb44bb17411fkak525gadDBBRRtJYYXRXRl1
  a5fg6220ad    4bi17b4441155aa256hlDwXRRUJYVYXYws
  62a520006H   1b717i74714416f26208URJVJUYDBPBYUJ3
  05500   6C      4i74bb477111aa52l96y6SUJJUDRBStJ
   0200  0Hd      411bb17i17413262fkqkqBlXDXXYUtMBe
  002   9Iv2        1417i47b14410agxxKHkfXMMYSYRRt3
    00 wKj5       8Ewj7b44b47b4406f6xCjHCdhUPnXSwR
      wCa0     8hNKKHj520744b47066aaq6CHxCkPhDsJJ9
     pCa      sNvpTTHxqja653003akfq66axgqCqcDRDnD2
    6Hg      sKjdQTHvvCCvgggd65f6g6avdaaqgqcRMUw22
    jC5     cKjaHOHvKOCvggxHCj52f2gvCjxaa5knsRBt2
    jx2    5Kj6ICKvHTKxg6ajxCHj52dqpvHjaga5c9Jh35
    dCa   9Kqa9KvHvOKHqadjdgjqja2EpHvgvqqj6nnhn20
    5qKh5sKva2HCvxvKHvgaAQNAjdd6lEHpjCvCgdhtwh5gc
     aqCKCja20vxvqvHxqawwcccnnaeUndgCvCja29t32dNN9
     05ada52  gqqCvvvj99002cnchPtDtpjxqd29h25dEAGOAc
       000   9AqITHvHd0256505h2nRMMndC6j2935cnagmuGTj
            cQCCTKqHv2255ad6009MtRUDMgcg032c950026uHv
          8lIvvKHvjva26daaja2 35RUMURMw2 005    5mmHu5
         wOvpCCxjdd600agdjqa0  JstURUnR3       cKmaCmj
        2CpTKqgda50  5aggqd2   89UsRsdw8      8ej22Cgv2
        2jHvdgd50   cjadja2     lhnndCd0      30  6Cdm2
        gvCjq60    9vagga0      3 96mvp        0 0mpag
        pCCCa      5ajjg0          2muI2         03938
       2CHHq0      0adjv2           auHa        00803
       gCHHd        2avCp           2uuv
      0vKHHj        0gjKHj0          gzK5
      2xOCAptn       agCCpAEI5     35mzvzwvmn
      6CONKTIIp      2jjKTAOpp    3pGmmGNmOjmle
      2jHOdKgAj0     0aavCcq56    l3g55mc5ds20l
       5jg9j8a2        0550200    3    208033 3
        000000                    0     00 0`
}

export const portrait = {
  top: 2,
  rows: `                                     000
                                     eV8
                             83     8YM8
                            0SB0  0eYVD3
                           3FYB333SZVMl0
                      80  3LZRheFZZXMw3      080
                    3rW03eWZUMWZZYXMw80     3eV3
                  3eWZBeSZYUXZYYXUDt90303008rYM3
                03FZYUPZZYUXXXXUMwDJFFFr88FWYUn0
               eySZZUYZZXUXXYDMMVZZZZZZYZYYXRD3
              eZZZYXZZYVVYZZPtUYZYYYYXXYYXRMw90
            3eZYYYZZYXXZZZYPhRYYYXURRUXURRDtc0
            8ZZXZZYXXZZZZYR9tURMMDwDMMMMDtn30
          33WZXZZXXZZZZYUJ9hDMDtnwDRRPw93000     0
         3rSZXZYVZZZYYUJc38hcchtDRUXXYYYXs3000003el
         3ZYYYXXZZZXUM90038hnwDDwDMRUPMRRXYWFFFFLXh0
        0LXXXUXZYXRD80603hwMUUXYXSBnwDRUXYYYYYYXRh0
        39hJRRXVRD800Su09MXYYYYXVSBnMRUUUUUXVURDc3
       0cEHacMDn30ad0mz0JYZZYXMtntwDwstDMMMMMwn80
      8LYNKzg330306zuz6lYZZYXXXVDDRUXXVshhnnc30
    39XYOm5zzgcntt3262yYZZYXYYZZYPtRXXYYS89303
    3YYOGzzuzzmpDURSVWZZYXXYXXYYYYVtRXXYYShth33
   0BYOGzzzzzzzzupERXVVUUUUVXRDtBPSlttDSXYLtMMl3330
   5TQGzzzzzzuuumaaadhDUXXYVRRURDccnDMwhhlhtMRUUUs0
   9TGzzuuma66dgmuugnMUXXXYYYVJRURBtDDMRB9hwDDMD90
   5Gzzum6amuuummd9tDMRUXUURVYYwMUUMDRRUUP9999303
   5zzug5gmda65228htwwwtBRXXBBPSDUVXRRUUUXS9nnn90
   5zum2a200005988889hwwthlPXlhhwUXXYMUXUXYPcwDMw3
   0uud00     03h9ccc9cMDDDhhlDRMMXYYXhUXXYY9wDMMJ3
    au50       0chcnnhhlMMMMwDMUXRUYYYBhSXXYP9tMMRR80
    0m2        0hthtwtthBRMURMUUXXMVYYL88yXYV888tMMRB80
     00        3DwnDDDtwnRUUXURXXYXhSYP9c8ePXch9309cc0
      0       0BRDnRMMDRtMXUYXMXYYYJ9SLhtn98FenDh3803
            30LURwBUUMMUDRXYXYRMYYYVc99tDDDc3ctDD3h900000
           3yXUUtnUXVDVUMUXYXYXhLYYVhttDMRRM83htn30ajCCCj2
          0lLJlhwJYYMMXUUXRYYYYc9SYVnMMMDRRUB0000dxCCxxxCx60
            03JMwYYPwXYUUXJVYYYchhYJtRURJlUUP00aqxqkkaafqqq6
           0lUUMDJtwXYXUXYJhYYYhwtlhDMXUP09UP0fkqxCCHCqa05fg0
         3eSYUMMUURXYXYUYYJcBZShDRDDRDUXP0088aqxCCCxxCxCxa000
       08SZXUDSYYUYZYYXMYYsthVytMUURUJJXe055afkkqxxCqfkqxxd00
      0FYXUJnSZYXYZYYYBSYXhDnecDRVXUUB0P36fkkka25akxxx5akqxa0
       3338tPZYUYZYYYBhZXlwRMtDRUUYXXc025fkqqxCx50006ga00aqk0
       33BRMZYVXZYYPhhJWswRRRMRXUMYXP06ffkxxxxxCx2444147702k0
      0yYXRUZYRYYVhctDlhDXUUUMXXXBXXe6kxxgfqxCxCCd17777bib000
     3LYXUDVYUJYycnwRMMDXYXXMsYXXeyS3kxxHCga6dxxxq047bbbii710
    3yZXXJhSYshcntwUVRRRYXYVhlYYX833aqCCHHxkf202gd1417bbbii4
    eYXXscwSLhwDMDUYUXRXYYXlceYXl06fkfCHCHHfqf01147b414bbbib1
   0VXB3eRMhhDURMPYXXXJLYYshw9VF26kqxkdxHCHkqq3177bii4147bbi1
   3P303XXRDMUURMXZXYXhLYshDM9336fkqCCa5kCCqaq2147bbiib111bb1
   0083SYUUMXYUUMYYXYP9yScDMM85akkkCxHq002dd0a0414bbbiib41111
     3rYXXRSYXXURYYYV9hcctRRD0fkqqaxCHx26600114b717bbbbii711
    38YYXRnXYXYUPYYYscDttRUU85kqxq2dCCx26ff5177bi417bbbbii71
    3VYXUhLYXYXMlYYL9tRMDUVR3fqxxq00dxx5ffkk37bbii414bbbbii1
    eYXUe9VYYXUh9YY9nDURwSXB2kkxxd2525a5kfkqa1bbbii1114bbbi1
   0yYS83nXYYUlccSycwMUUs8U05qkxx266650akkkqk17bbiib11117bbb1
   3XX83cDYXXhcwnhcwDDUU90826qkqa2ffff55kqkqq21bibii4141117b1
   3X80hhVYXlhDMDnwMw5UU35552qq50afkfkf06qqqqa14bbbib14441111
   0r08whXXP9DUMRRRUh3UJ2aa62qk02fkqfkk502kqqd111bbbi1177711
   000cDhVXctUUMUUXB99lB5faa65526akqkqk6110aka14114bi7177741
     0DMnBS8RXRRXXP8hn505k6ff526a5kqqkk51410221771117b147b71
     3RMw999UUMUVP8ctth56f0afaafa5akqkk047711114771111117b71
     3RMwcc9UUMUX9cntwn56f02kgaff50kqqg047741114771111111771`
}

export const up = {
  top: 3,
  rows: `                        90
                   1   2A0
                  1o   5C8
                  4ob  5xn
                  4io4 3kQ3                           1
              1b  1bio40fHe                           b4
              4o7 17boi46qR3                       471bb
              4bo741bbi70kHB                       4o1bo
              1bio714b771aqQl                    1 4o47o1
              14bioo144da0fCT9                   b44ib7o4
            44 17bioi71qxf5kCR3                 1bb4bb7i4
            4i7117b7bb75qkf5kHP3               41bo4bb773 4
            1boo714b7741akf6axQe              1i1bi4771E84i
            17booo74445qa6fa5axE5             1i47b1383O3bi
             17bbooi710xqf55qkfqvB           44i7441jAaO8i7
              17bbbbbb45qkf65qkaaOB         1b1bb1q3qCgK8i4
            471147bb77435kka2fk6jqQl        4i4775qqfqkH4b1
            4boo7444441qqa56a255qqqQ8      14b7492kqakfj14
             7biooob741aqkka52ka5gaCR3     b1770qxakaaAcl1
             17bbiibb771dqkfa2kk66HqOh    1b7443kqffadKjh0
              14biiiibb7136ff62a6dgCvN3  117b1kf6kf6HjvKn
             111114444413qkf622f5gkjvK5  44474kqk6afxkxI2
             177777bbb774dqkfa2gf5afvC2  4b1495fka5qgvK5
              17biooiib71136a622fa5fqg   1773qqaa6qfqC5
               11477114471kqkfa2056fga  11471fkf66kgC5
               11447bibb71gqqka5af5fq3  1b41fd6a5gfkp
               14bbioib7111356aa2a6aC8  1771akf566fq5
                 1777117774aqkkf6356Cs  414365652y5dyr8e
                  1447bbbb16kg6562f6qQ8 4712ff335lWLrSXXSr3
                  1bbiii714416kkf66adCE31442553SFeyUXVZZYXW8
                   177414b771qqk655a6qO9441aa323JXXUPDllSZXy
                    117bbbb44105ff65faxN34122eVyrySVRPU9d8cvPh
                    1bbii747745qqf526afCE436838PXXXRsSYYJDuzzO3
                     11117bbb43226fa5fffCA028PSMtstBYVURngd66u0
                       47bib47745kk6a2fgfvv5PVRDSYUwnPURn92  6
    22gj55             17741bbb1030kf625fffa5hhXYPDXJBwn90
   6kkfgqk6              17bii47742k66a25f5lUMthhnXXRUDn3
   0aqqkakf5             1bi717b71416k6555a53BVMMtYBVUMl
  5kfa6afffa               14bib4774116f5523PSBJXBnMJUJP3
 3f5fkfa566p5              14744bi44743056qqg69YVDMUPJRe3
 20ff522255H5            000017bi77b714106jjxxFF9XRBYtM8
 03a262030gH3         8wNOQIva4417bb4740kqgHKxjkhXBDPRh8
  0502   hHa       3hNKCqgpOTOvd4744742af6CHjCKqsBsUlP30
  02 0  nKa       9ICjd53tOUQHvqg6544dkfaaa5pHjqfwhXcn3
       3Hp      3sKqa3 3tKOOCvIHvjg6dkadCCxajagxwJcsle
       2vA3   0cICg2  39KvKHqTQHqqxg2sDpAjqqkav6B9wn83
        dCE99nICj63 033gvvHvKOHvajqaPRBJRNgCC63chhM80
        3gvCHvja2  cQNpjjCCqKHvd6d6ss9MMh6pd25c3t3l
         326622   9CCKKQKqqHHxg8htnc8wh35auK92d330
               359HCqjqvCHKHxj30008c30995pOK6jC3
              3AQOHqa02ajvvqg2560  005OOOGzdam5
              5KIHva2a6226a52aa3    3njvmg5ad2
              8gIvd6jjg50032650     09dd60550
              0ddd0adja0              00
                3 0dja0
                   00`
}

export const down = {
  top: 17,
  rows: `                                                  8
                                              0L8 8Sree
                                            8  lXVFPXXYVre
                                            ePreeJVXVVYYYYF8
      25                             000   388RXYYXPwn9LYYVy
   0cpjdq90                39ll330adaxKxd53SSJlhsMMJRUJd3lnAl
  5faagqkk66          0eBENNApHQKaaqqkqqxg98lJSYYXRsLXYLswzzKB
  0fqkqfafk6        3BQKCHQOHHCjaqxqfdqxCghVXRDwBwBYXUUBjggguH0
  ffkkaafaaj0      nQvgnOXTKCvj843666xHKQOv9JMJVXRtnPVRBc6225m
 25ka255256A0    3EHg6cOOQHqCv641pxkvHHHvjCqdlPLsSUDssh80    2
 02f362002jp    3ECd03KCKKqQK9b74akfqxKHgd59URwDJYPUJDc
  5502  5Av2   2Exa3 9HvKCAOg471qqfjxKC20adVSlXRFsBXwM3
  05 0 3Nj2   3Ava3  aqvHvHp7b73fkjCCO55gqadfsSBDRsXlP3
   0   aK2   8Iv635stAAqqxxa474xqfaxHO0366vHxncURXlMs93
       5Cp89wKj5  cCKQOOKH9bib16aaHxKt5gfpHvnNlXsVcs9jw3
       0dvHCqd2  2Hvvjqvxg7741gqk6jxOt02da65MR9Jhls33dxE3
        02653 55cHCj5325a37b7fxqapHqOs3jjd58s9nDhw8225fCN3
             3pQOHj555224iib4xk52vkkHT035dpd88MB1836565kHs
             0ppCq56d501774413ff6jCjHT802dOO53c0000a6f66qQ3
             3Avg56da3 1bib4aqqk5CvgCOt336OKa6j032036kafaCn
              0630da0 7iib78xxg55adxkHI03vHC5md36355066kfjK0
                  0  144444395ffa6CxgHA0jvg6aa13a2a6555qfqC8
                    17iibb45qqqk5qCajKp3033011111af2aa255xqt
                   1biib743xxqf66daqjHj    141441af5ff662j6K0
                   14414773956ffa2xxvxv    114741115kaff652vc
                   17iiibb15qqqf55CaHqp     17714413k3kk5f665
                 1booiib743xxxdaf565Cqd     4717774411gq5kak5
                1bibbb4477dq65fkk5a56C5     117bb177445k0kfff
                474117bbb7119qqk5kf56x0      1bb47bb17411kk3k0
                  17iiib7143xxk5kqf5a6       4714bb47b4473a187
                 4ioiib44b4gqa2xqq3fk0       1 1bbb4bb47714417
                7oiib71bbb4511qxq31kg         17bi47bb47b477 1
               7ibb414iibb1746xg041q6         1bi44bi77bi17b
              1744147iiib4bb75814b4c0         4b117bi1bib4bb
                  1biii71bbb44717b11          11 4bi74bi44b4
                 1biib41iii77774b7              17ib17bi14b4
                1bib711iii74bb4bi1              1bi11bi7 4b1
                7b7111iiib4ii71bb1              1b1 1bi1 77
                11   biib1bib17b1               11  4b7  41
                    7ii71bii41b4                    7b1  1
                   1ib711ii7 14                     74
                   bb4  7ib1 1                      1
                  171  1bb1
                       4b1
                      171
                       1`
}

export const strike = {
  top: 12,
  rows: `                26
         7b     0dp8
         1ii7    36qAlc3      0
         17boi71  02fxKTB8    560
          17biooi41336gqCQJe3 36g6
    1i4    17bbiii713302fkCOTBe05fg93
    17oi744 147bb74qxqkf62akxHHTs36kxd9
     17iooobb7114443qqkkf6256fgqHTe5akjA9
      17bbiooooib77405affa6qkf6CgvQs566gHw3
       147bbbbbbb773qkkf653aqf6dvIvQl56ffxE3
     41  11447744413qqqkff6525226jCvT52akfxn
     4iib7bb7bibbbb416ffa550fka6kadvK9556fgx0
     17biiooooiibb7740fkfff6225526aqC226a6gd
       177bbbbbbb74413qqqkfa56kf5aaq65625680  Fr8y8
        111444711477740ad655626652fq022255sWr88PZXXFe
        44477biooibbb410gkkff605a5fp2652322BXZZYXYYYZSe
        4iioooiiiii71473qqqf5665f5gA0222rSyelwJJDlSZZYXr
         1477bbb7447bb74132akfa255fO32330hVYYYUMDB89lPtEBe
           111114biibb4141kqqf555f6xE03LSrssBBBSXYSdacmmGQ9
            147bbiii717771qk5aff226dCp00sVURMDsJPXYVMvmmmzg
            147bb7417bbb4410kkk665kffaFRDcLXUMDSYURng020 aa
               1117biib17776qg5ff50afa2ehLPBJYMslPMta60  0
    595kd9     17biib44bbb1111aqf5626f6lRDtlYJJRSsnsjf6
  2fgkxqkk6     144117bib17714355ka523yVJJRBnlYUDt903ga
  26qqgfkfk6      17bii74bb44741aa5a5266lJBYMBVsUwc  2g2
  akfkkf6ff6       14417bi74b7471163axCqqaXFMDtsXtt8
 2afk652666p         17b717ib1771412dajKHjg9XRUDBU3
 25f5552326K0           17b717b174afaaHpgKH6VJBVhse       ee0
  56050  0dC0        389000177174fqffdaaCCgkyllVs963     tGge8
  0200   hKa      eBQIKCxg6a5501418jHCqgd2vj5DseedHOw9 2wua500
   0   8ECd     9NHqjQUQHxqjgdd63etAngKvf6j5hsc83dmuzKKGm629
      hOj2     sKqanQTKCxHCvvxjdeRwDRwDMRB39hn8c36256gzugmuHc8
     5Oj3    5EHg5sHQKqNQHvvCCjhRePXDUUXJVFc3n03 0  2mg6660608
     dH9    9Ixd2hKHHvQQHvgqjjg53JUsMURXdjc003      6m502av2 0
     6xK93cEKqa33HxHvKOHvdapDDwhel8MMMLlmOQ5        03   029
     3dqHKCqg5  aCqvCKHvg9wncchh95BlMhh5mzHQd    38  0    03
      35ad653   gjvCHCxq580330033090D0n35dmzKAc9tKO80     0
              3dxQTKvCCa025660      3 8   2duGKvmaa3l0
            cEIHQOHqCvd366ad5              0muzOn00000
           cCCHHCqjda526adg6              8puaamHw   0
          6CvCvgd50025aaa63               cu6000m93
         cCCqd533256aa300                0h20   089
       3pHCv6   0agdd2                   03      03
       pKHCd0   06ag5                     00     0
      5OHKv9     5a3
      dOpTpA
      5daAaa
       0232`
}

export const glide = {
  top: 18,
  rows: `                22    5apwwBwnc9
                2afgppAqvxvxxCKOMn
           20    2056aaa6kxAAxICCKNh
           3afjppqxqkfa5225kk6agjxCOE           h  ss
      4     306afkkfa6afff6206fa626qHt      9h  hRVBBVLyl
      7ibbbbib7410akqqqqk66a65a6gga5gK65aff6 BSyysDRYVXYYLl
      14biiiiii7413dgga6fkkka56265ff6qA6aaagf5hRXXXRtsSYYYYl
        14474444bb7416kxxqkaagfa555aa6Cn6afhhsBthBDwtnh0ePUJ
         147iooiib71415655fqqqf6ffa5kafHt6a5sRRDPXUMPVXBpa9vIh
     4biooooooiib44777113gqka2fqqk655fafCNh56cBPMMMtJXXXSMuzzOa
      47bbiiib447iiib477411111665akf666fajHNplPXXUDJJJXUDdgdgza
        141414boioo74bbb477747740gkaf65kfaafkfttnsURwVJwh8222g5
    56f6  4bioooob17bib7bb77bb74441fkf655ka6sXURwYVMMDtn5    2
  6fkqqka 177bb711bio47io77iib4bb44106ka655629lMDnnXUMRl
  2fqqkff5      4iib1bio77iob4bib7774435f6a628VXMMMSVJRh
  kfkkf66d9     1414bib37io47io77ii4b7440565a9lhUUwJhwn8
 65kfa622aA       588hA8i704ii47i74b747352dxxgaSXMRwtw5
 25a652005H2    9wKCvjjaad6440030203256gdjCCjxdlcRRRts
  5602   jj    cOvd65aHHvjgddaaadda55gCvdxdaCqkaBUwM9
  050   pq6   nHj6  5HOCvCHxqgadgjgajxgddgga6kqcJcMc
   20  jv5   dHg5  haCHvKTKCjddnttn55tICKHqdgfnnn5h
       vp   nHg5  pKvqvCOKHvjctntwtcDwQQAvqg5act9
       gHpnIvg5  avAHCHKKHvjd222009chUBnUEjg5223
       2dqqg65  dHCvvCCCvqjj2562 3530ahRldp592
         22  5dAKCja5adgjqa5a60 33damu25gu52
            2CQHxq666552025a6  338dzGg5mGg
            2dpxjagd6          09uzug5gga
             6gda6d6            2aa5
                 22`
}

export const recoil = {
  top: 1,
  rows: `                   1
                  1i1
                  4ib    56
                  1bo4   j5
               74 1iio  2qh
              1bo  7bob 2kA5t                        44
              1boo44bbi70fK8K9                    5  bb
               7ioo44bbb1axpCn                    p24ob
            7  1bboo147743fCvN5                  cI3ii7
            bb  4bbii444k65kCHJ                  Ex4ob4 17
           1boo414b7b711fqa5kxKcc               nOk77744ib
           1bioob14774ag5gk65gxCN5             9Qx67747ii7
            7bbooo7144gqqaff52fxHl           9tICk0417oib4
            17bbboob113qkka666qaxOc          sIHk2637ibb7
             17bbbbb7415kkfa22fkfHE         9Qxk6fk3b7b744b1
          171 147bb746qf56fa2fffavO9        tKka6kf47741bob1
          1boii7111445qkkf6226kf6jKt       hOxk6af0414ioob7
           7bioooob7415qkfa626af5qCj       NHka26654biiib71
           17ibbiiib74125aa65qf65kCa      dHx6f2ak677bbb71
             4bbbbb774gqkf6225ka6qd      Bhjg656fa147741141
              114774116qkgaa2fa6aj5   sPysUSl226501144biib
             114777774136a552ff5kd hslySXYYXUswJc047biib71
            4ioooiib7715affa525ax6 5sMRUSsllwvuzK81477741
             4biiii7441qqkka2a6gx5  eFXRRVP8huuddm444111
              1444147745aa66556kA9nPURMMXPFVAg550047bii7
               14biibb410afa5q6jA998hRRSSXXMg02544147741
              4ioiii7141fkkf5afaK99BXRDwYRRA5af0447741
              14bb414773qqf662a6CnJRDMRMDMRwdgmm1477b7
                 117bb7150afa5qfqA59PUXDXURRJh05474111
                 4iiib1445kka55a6CcJRPBDYRXRYPJ84777
          5f6   1bii71774fk6aa5kagv9hDMMPtXXMPMy41741
      5fqqxgkf   1414bbb141fkf62fafhURVRMRBXMXVBs44
     266kqkkkfa    4bii4771faaf6af5PR9LaVSRDRJXM871
     5aqkkfffaaa   7ii17b7140kfa62BtdqqqnaPURVnwU8
     akfqka6555vc 17417ii477133ka55qCCKCxqhVRRMRtB
    2a5kf652002gA    4ii47b7771305qxHxHjKqkllSUMR3
    22aa660   0aK5  17717ib7b7473kaxgvggxfC6nBsBhc 6a
     0a650     dH5     7ib4bi47755gfadqfgaq6MDww9cpKOAa
     05220     Iq5     741bi47b43kakkCCxxfa6tDRM9HuguHCp9
      2002    ECa        7b14bb1fkkkCHqHvkanthXtpma5dvCjg
       0    9NCd         103b7025afqCdHH6g5tDnB5ma2 pjdcc8
           cOCd5         6d62566566vagHdJychDcc2a5 8855833
          5NCa        5nAxjgdgjd69nhwjdMXVwdc5n25  33 3 0
          jHd        wQKCCvvvvqg6wwRMnMRUgGOId2
         5vC6       EOHQKCqvqqgd5cUUDRMR8aamzQp
         2vC5      tQCQQHCgggdnncRUnURnl8322gzOp
         2jHd    9gOHCQOCHq6dtwnBP9DRR88 3  5GzHp
          avOn59wCdKCHOKCOv5nwwc583Rhw      pC6GmI
          2dvHOKCdjHCxHHHQx6w92223 w58     e9a5vnd9
           26ggd62jCxjCCOOv5525add22       30 0d638
             222  avqvHHOHq0266djqj           0933
                  5jqHHCHvd26adagqC2          00
                 nKCHHvgjd056agdjgj2
                nOvCxjg62   22ggqd5
               2xjKvd52     2ggjd2
                dqHx6       6qdjg6
                5vCKg       5ddjvva
                 gHOC59      26gjvHjdAA9
                 6HHANIAn      2dqxOQpIp
                 2jHQvtKg6      2agqv9j90
                  6qnchg33        222020
                   300000`
}

export const fallen = {
  top: 38,
  rows: `                             22255
                        59cpdgxKKOAtc
                      3ajqqqkgaaCKHvCpn5
                     47743qCxxka56qHCkxI6dd6
                  4boooib4326dqqka5gkxqqInfqd5
                4iooobbbbb74axxkfff6jxqqkHp6kq6
               114147iooii74110fxqqa2aCCqgxA6fh9 9
              4bb4iooooi7477742jqdaff65gxgxKd5tS9Jl
            17b7boooo717iiii744416qqqfdCxqfxIccULwS  l
            304ioi7117iooob7bbb70kqqa556akqfHhltUMYF Ss
         9ctAj203224iooi74biii7111112kkf6xxkqjJSMUUYlMVh
       9wOKxjdjvqja34111biooi44b77416xqk55fCkvcRXDDUVtUVc
      hOHqga5vOKCHCqa54ioob117iii7471000fa6gkkBBDwXJMXRUV9
     tOvd522dHHxOTOHqa141017biob47bb7411kka2kasXVDwXURYUXS
    nKq6   6jxqHQOKCqg05537ib717iiib47741202a6hwXUMtUYUXYXJ
   dOv6   5aajjKKHHvqa2ad60017iioi47bbb712a5cMRDnDRMnDXYYYXy
  5ACa   2jd5gCHHCvqg269da64boob14biiib1565f5tDtBMMDMnlVYXYV
  6Kq5   agaCCxvvqjd5699hnc31144biioi405fqf2hwnJURDSURtcPYXXc
  gKd   2a6ddjgaa66pOAAOdcn947iooib40agfa5f5nwnntnPUUXlMtDRR9
  dCI6 5fkxxkkdjpAKKAITpIa57iob71115qqqHjdd5ccwwnchwRUXes9hvc
  5jHI9kffkfqkkdvCxHQwCAA6201144746vvqHgzQTKKEpvKIvwhwMUMpumOn
   6daf6kqkkkffkagdjCndnd3177bii72jdaHgdmmmuuuzOpmlcl9wpgmuzzK
  0025aka6aa666f00226225204bib715d6a2p02555555ags53e38926a66gz0
   256522a622255            11 020   2        2200030     0226
     0000000222`
}

export const folded = {
  top: 15,
  rows: `                                           3Jl 9e
                                       8h   tXPhSFll
                                        BSByrDRYVXXYs
                                        8tRXXXRwRYYXYS
                                      e 88lDRMwn98sVXUs
                                      sXXYYURDwRUlp88nAt
                                      8cBDMRRMPUYXsntuuKE
                                      elPVUUMtSXUUPpmjmzO5
                                     lPURYXMMMBPXUMnaa66u2
       266                            3cDtnSXRMPJth9    a
     6kxkgk                           yURwBYPUUMDwt5
    dqqkkqkk                        9BUDwRJntXRURMMt
   56kqkqgfk6                        85sURMMDPwYUXMMc
   dqkkffafaa                        8JVMMUUDwwYYUXRXs
  5faqkfa655da                       lsnwXYDURRBXMXXMJB
  a2kfa55222dH             59tjINn5  3wMPSlBXRXMswVYXL8
  25aa260000aKa          26jCvqxKKE66nn996nJVtXURRwVVVL
   66250    aH6        6pCqajxqagCKKIEIOQTAscaYVXUUDVnVl
   2502    5AC5      aqxqf6xqkkggjkHCxHHxKOpxxFBUUXXDw9s
   02      EHd      2a66fka52xxkffa66jjfCxHCjHfaVXJYRUM5
    00   cIHj5      73kqqkafa55xxqffkfaxxfCqjKqvlSnVPRPl
        nQvg5     4b8qxqagqqka6qg6qxqaag5kkaqCqHdtDtLsMc
       nOv6      bb43530qxxq66a62fqf55aa6ff2xqqCfMMMntB5
      aOv5     1ibbib7116a50fqkk66666kkf6k56q6qxdUMUtM59
      AHa     7b7ooib7b7741aqqk6fkk5kkf262aa6fjqnBRRtR25
     6Hv5    47ioib7iiii4474301aqf3130112gqjqfk6h9Pshw5
     aHq     7oob7boooi47bbb147114771770gqqCxd6f5nhnn62 ahc
     6xC   4bi747oooo74biib47bb17bb47b4djqCHjqgqcDtDh5aAGOOd
     6qKc  83207iob417boi44bib17bi17b0a6dHHjvvvqcDcM5gGumzKK6
     0gCNccwCj500301777414b7117b71440cncHCavCdCa9t9cdmja2mzHA
      5gCKKCg655dda66656503253335223MRDdd9dHjdv59h9agd25gmmKvd
       5dgda52 gvqjCCqjja6nnnnnnda5RRwDDwnpj6dahhn5ga5 dGadGmv
        2202   aqqHTKvHv6h50003ctcscwUUMDMddg56cc9a62 5l6 aQdu
              cKCCQKCHHj00556a625h9wUVMRUMwwn590252   32 2mv56
            ctOHvHHCjCq626da6gd5039UBDUXRRDMn23  0     0 0l083
           pQHqxHCvjgd5 2aggdqg6  s8tUXMRUlRc           05303
          5KqIQHvjga50  2agdqja2  39RSlRXs6R9            0
          dCvKvjda50   2jdgqja2    nJ5MRhgvc9
         2vvHvjd5     2qggqga2     c3nD2dmO6
         5HCHCd2      2javjg2        852mmKd
         dCKHv5        6gjvv2           duCI
         pHKHv5        2djCCg           2uuKa
        2vKHHj96        5jqHvjpjc       2gGuAaah
        6CKIHTAId       2dqvKTpQp9     npuuGuKIvKc8
        5jHQtHAIa2       5djxH9C96    scugautdusa8s3
        2ajv9jcd83       025ac0900   3806226h55e8080
         00000000                     3     33 30 0`
}
export const sheets = {
  portrait: [portrait],
  standing: [standing],
  folded: [folded],
  battle: [standing, up, glide, down, strike, recoil, fallen]
}
