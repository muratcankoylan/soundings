// The flag: nylon, three by five feet, on a light pole of gold-coloured
// aluminium. A rod along the top was to hold it out. It would not extend fully,
// so the cloth hangs in folds, and with no air those folds never change.
//
// The pole and every fold were measured for this museum on NASA's
// photographs AS11-40-5874, 5905 and 5886, which see the flag from the north,
// the north-east and the south-west. Thirteen photographs were solved together
// for their cameras. The fifty stars and the edges of the stripes were then found
// in all three and joined into a net. It repeats them within about one picture
// point, which is six to nine millimetres of cloth, and the two side edges within
// four. The small creases on it come from the light in the same photographs.
import {bar,gather} from './shapes.js'
import {GIRTH} from './solid.js'
import {WIDTH,shadowCode} from './sun.js'
import {heightCode} from './regolith.js'
import {stayCode} from './witness.js'
import {time as at,LIFTOFF,clamp,dice} from './frame.js'
import {PLACES,stands} from './places.js'

// What    | Value                | How well it is known
// Foot    | 8.21 m west, 6.49 m  | Measured here on twelve photographs, within 0.12 m: see
//         | north                | places.js. That is 10.5 m from the centre. NASA's survey found
//         |                      | 10.7 m, within 0.2 m:
//         |                      | https://history.nasa.gov/alsj/a11/a11Photogrammetry.html
// Top     | 2.18 m up            | Measured here, within 0.05 m
// Lean    | 2.5 degrees, to the  | Measured here against the horizon, within one degree. NASA's
//         | east                 | survey says two degrees to the west
// Rod     | 1.18 m, to bearing   | Measured here, within 0.03 m and 1 degree. The cloth on
//         | 109, 5 degrees down  | it is 1.52 m wide
// Up      | 110:09:43 at the latest| Houston: "They've got the flag up now". Air-to-ground
//         |                      | transcript, 110:09:43, printed page 390
// Down    | 124:22:01            | It fell when Eagle left: https://www.lroc.asu.edu/images/537
const FOOT=PLACES.flag,TOP=2.18,LEAN=[.025,-.017],ROD={long:1.18,bearing:110.7,drop:.0737}
// All shapes below were measured in an older frame, against Eagle's upright instead of
// gravity's. They belong together. So the whole flag is turned to the bearing of the rod and
// to the lean of the pole that the survey of the site gives.
const DRAWN={bearing:ROD.bearing,lean:[Math.atan2(Math.hypot(...LEAN),TOP)*180/Math.PI,Math.atan2(LEAN[0],-LEAN[1])*180/Math.PI]}
const RAISED=at(110,9,43),FELL=LIFTOFF
const WIDE=1.524,TALL=.9144

// The net of the cloth in millimetres, seen from the pole's top: along the rod,
// down, and out to the north. Fourteen rows, one for each edge of a stripe.
// Thirty-one columns: the pole side is 0, the stars end at 12, a hidden pleat
// lies at 14, the great fold stands out at 17, and the free edge is 30.
const ALONG=[
  [19,67,117,168,217,266,316,366,415,464,512,559,605,645,685,696,704,710,778,836,884,925,961,987,1010,1034,1060,1085,1108,1130,1150],
  [18,64,111,158,206,255,305,355,405,455,505,554,601,648,696,688,677,659,744,814,869,912,949,980,1010,1039,1069,1094,1115,1134,1150],
  [20,62,105,148,194,243,293,344,395,446,497,547,597,650,702,681,657,631,713,786,843,886,921,955,989,1022,1053,1072,1090,1108,1125],
  [26,64,102,142,185,233,283,334,385,437,488,539,590,647,701,677,650,622,686,748,802,845,881,918,953,989,1022,1037,1058,1083,1110],
  [33,67,102,139,180,224,274,325,376,427,479,530,580,638,693,674,651,625,668,714,763,810,852,886,919,954,991,1007,1029,1061,1102],
  [38,68,101,137,176,217,264,313,364,415,466,516,567,620,672,666,654,637,661,691,733,783,832,862,892,926,965,986,1010,1044,1089],
  [41,68,99,133,170,209,250,296,345,395,445,495,545,589,635,643,647,647,656,676,715,766,817,852,882,917,957,981,1007,1035,1076],
  [42,67,94,125,158,193,230,271,316,364,412,461,510,549,590,605,617,629,642,668,710,764,818,857,890,925,965,991,1021,1054,1096],
  [42,63,87,113,142,172,204,240,280,325,370,417,465,508,546,568,583,596,627,668,719,777,836,877,914,950,985,1013,1047,1090,1145],
  [40,57,75,97,121,148,175,207,243,284,326,368,413,460,504,538,564,594,627,674,736,799,854,901,942,977,1009,1040,1079,1125,1172],
  [34,46,60,77,97,120,147,177,210,247,285,324,365,417,466,511,553,602,638,693,759,820,871,917,955,986,1015,1045,1079,1112,1139],
  [26,33,42,54,70,91,116,145,176,211,247,285,324,375,430,486,543,602,659,730,794,845,891,926,954,980,1003,1029,1055,1079,1101],
  [15,18,23,30,42,60,83,110,140,174,210,248,288,346,404,465,535,607,694,762,817,862,897,924,946,964,981,1001,1024,1048,1073],
  [2,2,3,5,12,26,49,77,108,139,172,208,247,307,371,444,531,627,738,812,857,884,900,918,932,945,955,971,993,1019,1047]
]
const DOWN=[
  [1,4,7,10,14,17,20,23,26,29,32,35,38,40,43,43,44,44,49,52,55,58,60,62,63,65,66,68,69,71,72],
  [69,55,50,55,62,68,75,80,83,86,91,95,101,95,93,87,86,88,108,119,120,118,119,124,120,119,118,119,117,118,122],
  [134,118,112,115,123,130,137,143,146,150,155,160,167,162,157,149,144,147,166,179,182,178,176,180,179,181,179,178,175,176,185],
  [198,183,176,178,185,192,199,204,209,212,218,225,234,231,223,213,205,207,214,224,228,226,225,228,229,234,232,226,227,236,248],
  [262,248,242,243,249,254,260,265,270,275,281,288,299,296,288,276,266,264,268,274,278,280,282,283,286,285,286,280,284,298,316],
  [326,314,310,310,314,316,321,326,332,336,343,350,359,357,350,337,326,319,323,325,326,332,337,338,340,335,334,336,343,361,380],
  [390,381,378,378,380,381,384,387,392,396,402,408,414,409,401,392,382,375,376,377,381,390,397,398,399,395,392,395,404,426,445],
  [454,449,447,447,448,448,447,447,449,452,456,459,461,454,444,434,426,422,422,424,429,439,448,452,457,456,455,456,464,482,494],
  [519,517,516,516,516,514,509,506,505,505,505,505,506,502,490,477,465,453,462,466,478,490,496,506,508,510,514,516,522,530,527],
  [585,584,584,584,582,579,572,565,559,556,553,548,547,543,536,526,512,498,514,526,537,547,554,562,561,563,567,570,570,572,573],
  [649,650,652,651,648,642,636,629,622,615,609,603,598,595,587,576,563,551,573,587,599,610,616,621,621,620,622,624,623,625,623],
  [713,716,719,717,711,706,699,691,683,676,669,662,656,648,640,630,620,609,629,636,652,668,677,680,680,679,678,678,674,672,668],
  [776,783,786,782,775,768,760,751,742,734,727,722,717,711,699,687,681,668,674,697,717,733,739,739,737,734,731,726,722,722,719],
  [839,850,853,848,838,828,822,813,804,795,785,777,770,762,754,746,743,730,720,741,768,788,795,795,791,789,784,775,771,773,770]
]
const OUT=[
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [29,20,15,14,16,16,14,11,9,7,6,7,7,5,0,7,15,25,8,-5,-13,-18,-19,-17,-11,-5,1,0,3,10,21],
  [49,36,27,25,25,25,22,18,15,12,11,11,12,8,4,19,35,50,17,-7,-24,-33,-37,-35,-25,-10,9,9,12,19,29],
  [64,47,34,29,28,28,26,22,18,16,15,16,18,15,12,35,58,80,38,1,-25,-40,-45,-43,-28,-4,25,28,27,27,28],
  [73,52,35,27,26,26,25,24,21,21,22,26,30,28,26,53,80,109,58,15,-14,-32,-39,-35,-17,12,42,47,43,35,24],
  [76,53,34,23,21,23,25,26,27,30,34,41,49,49,48,74,102,133,81,40,13,-8,-18,-14,7,38,71,70,61,45,24],
  [72,50,31,21,19,23,27,31,36,43,51,62,74,76,78,100,123,148,105,71,44,21,6,12,34,66,98,96,83,58,27],
  [62,44,29,20,20,25,32,40,49,59,72,86,101,106,110,128,145,162,136,109,84,59,39,43,62,90,118,119,105,76,39],
  [48,36,26,21,23,29,39,50,63,75,90,107,124,133,142,156,172,189,171,148,119,89,67,68,83,104,126,130,119,93,53],
  [33,28,23,22,26,34,45,59,74,89,105,124,142,157,170,185,199,211,191,162,129,96,74,71,80,94,110,118,115,101,78],
  [19,19,20,22,28,37,50,65,81,97,113,132,150,170,190,209,226,236,201,161,119,82,57,52,58,67,80,89,87,84,83],
  [8,12,16,21,28,39,52,68,84,100,116,132,147,171,195,221,243,261,208,154,103,60,29,21,25,34,45,54,54,54,57],
  [1,6,12,19,28,39,53,68,84,100,113,124,133,154,181,215,249,280,210,144,86,36,0,-13,-11,-2,9,17,17,17,18],
  [-6,0,7,16,27,40,54,69,83,97,107,113,116,135,164,203,246,289,211,133,63,5,-34,-51,-50,-40,-27,-21,-20,-21,-21]
]
// The small creases, from the light on them in the same photographs. The Sun lights
// a point more or less as it leans toward it or away, so 105 rows of 181 letters say
// by how much each point leans: two degrees for each letter after Y. A number between
// two points is that many places without a lean. Where only a shadow or another part
// of the cloth was seen there is none.
const LEANS='.51. .51. .51. YYUacXTPMNORSSSPPRRROOOSURSRRRSRRQOQQQRTTRQOLLOVYUTWVTTRTUSMTXVceZXXX.11.WRTWVSPRabYbZWUYZXZZWUVWX.v.aaXWVVWYaaaaZXX.4. YYSVbXSOINWYYaaUPOQSNHKYeVWXVVYWVWWaXWXYUSSRLGJZmgYXWYZURQNHTjbeedZ.12.ZZQOQXaRHLbabbRRaccbbbYZZ.v.ZbbZTLRYaZXUPPNSXYYY YZUUWWTPQYjmlijeXSTcVQRafafebbhcbZZaZXVVVTYXTNGNaffcbcgYVNGGOihfhfbZ.11.ZaVIJOXSSKbcaaQSbccbbbZYXX.u.ZaaYUPRYaaaXPNNRXYYY YYZYVWXRVemppqlkdYYcXQSVacffgkmkgcVSTSRTWXYcbUGFOcggglkhYPGGHSbnlhda.11.ZacYYddbcKPXTXVUYccccaZZZ.w.abXUSSVaaaZUOPRWYYY YYZeSQQRZhmjoqoqgccdXQMRYadjgijjgfcYYZZbcehigaLGOflihnpkZQHGGLVfigca.11.ZaceSPPRKGGSSWYVKbcccbWW.w.XWbbZUSWZaZZZTQSVXYY YYWVOMOTbjigjqyxoihfaKHRUWZfcdiihfjfcfhiinqpkYRPTckikmqsgaTMKQUbgcaZ.11.ZaceaYYXUSQUWXYYXaccccZ.x.XWXZYWVVYZZZZZYVVXYY YYSSOHNUdjmlhltyvibffNGOSUUTTYlljedecehjknptoTPRVbfijjlvpdXRQSTXgcaZ.13.ceccedXbIaWTYZZXVXcbaZZXX.s.XWVXYXWVVXYZZZZaWWYYY YYSOMMPZhjjibdjoojVQOPOPRTUVVaorjeedZcegihlmZSSUWaceghirvfXTUUTVZZZZ.11.ZZYbYadZQUJXRPQUXYaYcaZaZ.v.WTVaaXVVYZZZZabWWYYY YYWNEJQXcgggfaekodUJGNQSVUXaZaeiijijhefimkfdTTWadcdffhhlreZWcZYVTW.13.ZbaYZWZbWWSPaUQQPRVYccXYZZ.u.WTTXaaXWQUXZaabWWYYY YYaTMHOVceeggehlneUPOSSSSTafaZZcchijmkfgtmYVVWYeeaegfhhlhcckmlhhZZ.14.ZXWXSVcZWdPcZWVRQOVdcbYXX.u.XWVVYZZYXVYWaabWWYYY YYbVVYOSYcefedhusbQPRRSSTUbfcddhgfehigcaihVUXVWZZZeedghjigdgiigfeZXX.13.bTYccZZcacZXVWYVVTZbbaZZ.u.ZaZWVXZZYUXWaaaWWYYY YYYUbcVTcbgeeaahkaTRRTRRSTXdkdcdhdcahdabbcYXYXaYWTdicadbZZbeafdXXXXXX.11.acgdZYeebdebccVXVUVYUZaZZ.v.ZYXXXYZZZXYZZYUWYYY YXdYabZZfigiVSSadXTQQOIQRUZahdYYXURTTRRTWXTUWWccYWZfdbZZaaeeffbZYXYX.11.ZadfgfdUaSSXPWSVUZcdddbaZZ.u.ZabaXWXYZZZXVTRTVXYY YXdaXYaYcgdVRONQTRQOJHGJPWhdgeYVVWUTSTQRSSPPQQPQONQVWXXVUUSTTUUVW.14.ZZbebZXWXXWWXZaYXWXadcZ.w.ZZbbbaZZZZZZZZZYUVXYY YXcZVVVZclpWMGFHLONGGGGLSYgjjjcXYdhhjodVVZYRQPLIGGGPSTTSSQPPPPSTUW.13.ZYVZdfZbffZYYaeedZVZdbVUVWX.t.ZabbaaaZYZZZZZZYXXYY YXaaTSTVepugPGEFFGGGGGHHPXhnkgdabbZcntmXWXYWVXYXWUUSUWWXUSSSRSTUUW.13.XXTMJRUTQSONNLPROWUVYaaaZ.u.XXZbbbbaaZWXZZZZ.5. YXYWUYXYeptiVQKFFFFGGGHHMScjjghfeeedkrrcWTTVWVWXagjdZXZYYbZZWadZT.14.ZcgSHEFIMNQUWTSRMONNRVYZZZ.t.XWTPSXZbbbaaZZaaZ.4. YXXSTmfXcmqgYSOEFFFGGHHHKRTZifhiggfihklkXQSVaaWVZcdbXVYXYZZZZbfYX.14.adjlUHMPSUVWYSTUSSPKKMSUWXX.w.XVTUWZabaaaaZ.4. YXWRTojcbijfbVPFFFFGGHHKMNSYhhdecbegdgfbWQRRVXXZbbaabcddcYZaZZYX.15.adhmkVSTNLPPTWSXaVRPHLQTUXX.t.XUUXabbbaYXYabba.4. YXTSWjgekiggcUQJEFFGHHHPRKQZkqkidcgijlebYSSSPRXbaeZYcdffeZZcaZX.16.aeimnkPQSRJLQVYWedXbaTVZZXX.t.ZZXSSVWXYXWXYaaa.4. YXVRZjceophecTRLEFFGHHHJQLRYiiilpijnpgfgeaaXWUYdjfZVVTUVWWXXbW.17.adilmnjjkiYTTSUWadZZddbaZYX.u.ZccYSUWYbbXUXbaZYYY YXXXakebmpicYTTQFFFGHHHHHIRXfcZacfhijfceffihifbceeaYZXTUTTWWVX.17.ZchlmmgbbaXWUTUXbcaabbcaYXX.t.ZYYXXXXWWYaaZZZZ.4. YXWYffgnooneWSUVLGHGHHHHHHLWigcfmjjgeeaYYacbbZYXYYYaffbbeaXUS.18.ZchklleSPfQdTTSZfgcbcccbYWX.t.ZZUQSYdaRTcdYXXXZYYY YXXcdbcimkphTPXcTQSOHHHHHHHRheZZdehefcaaYabZYZXZaaZVYdgedZVQW.18.ZbgjkhmicTVefXgZYaXXcdbbaYX.t.ZaaWPNSbdWUddbcaZYYY YXWbXUYchlngROWYUVbTNHIIHHIOVWSSTVSRQPQSWXZXUUVagieZagjhbWVV.19.ZcgjkcjYhXWijUVWSVYWaaZZaZX.u.addZQMNVfZUZbZZZYYY YYZdWORZdhjgQMTWSSbUNHIIHIIOUUVTSTSSTUSSUXYXSPLNSVXVWZebVST.1a.acfijXYhWXUekeUWXXVWWWWWW.x.bdfeXLLafbVYcZ.4. YYZgZSTWbgjiPLTWRQUUNHKTRLIVYVYYXYWZdifcbcacWSORTTUTUXZXSMU.1a.acdhiiPaZhYhhicZYYWZabdbaZ.v.XWYbfgYMRZfdWaaZYYY YYYdbZVTXejePKTUOOSURILbhaQLRSRSUZaWZfegedeecZTXbcgfYaZWRL.1b.abdghiZcggcacbiXWWcZfgebaZ.v.ZYVSVfgTNPWgaWZ.4. YYYecgYSZdhYNLUQLHRaWNKXhffTKOHINSTWXYaafghlggUTZadgcdfaOT.1b.ZbcfghgeabadbegihgiiihecaZX.r.XYXVYaUPahgSKKafdaZYYY YYclmmZQXcbSKNRPEDOafUQYjjfdXKIHHJQUVVUUWXdlgjfbccabcacXKX.1b.ZacefgeedbaYYZZZZZcghgecaZ.u.XWWYYWYdhbSQTZdbZYYY YYflmmeRSXXPQORPIDLVcYUXidbfneTOOQTWXXSSVWWZZbdeggbYbddSK.1c.ZZbdefeddceacaVUYYYhhfccaZ.u.XXXageXWeiWMMUfbZYYY YYdllmiXSXXRMMSQFDMVeZVWggadxweVWVZcccVUYcdbZXYbjhaWXbXNT.1d.ZacdeedacbTcXPXSZcZfifcaYZ.s.XWVTVZVRYdkjTMPfcZYYY YYXdkhbcYZaSOMRSIDKXhbWUaeabm1nWQTWaabZYabdhedZbehebXVLHX.1e.ZbcdedUccbWcYWXZZRPbecbZZ.s.XVQOUaUNUcjliONTdZYYY YYXbiaYbaceVPMPSEDMYjcWSXffbeuthPRSWYYXYbjhecaYYdhgecVKK.1g.abcddccccWUecVbgbUXXcbZZ.t.ZXPJINNLViklYKMbZYYY YYZYjaVYbahYRJNSFGOXgeVNWiogjpvkbTSVVUTXeefcaYYYfmhefZTU.1d.XXYZacddcZbbcVUaaVefiYRab.v.adfTHGNMUonnjOLVZYYY YYddZTUVZdgYTIPRLLOYfcVJUepkehqlaWYZbVRSWbbbWTSRUbaaaZVX.1d.XXXZabcddVbbbcYPXdddddTabZ.t.XXdhjeVcPIllfodKQZYYY YZgdVMTUWbdZQHOQLIOYcaULTZjldcljZWgeceaWXcijYURKKQSSSTSX.1d.XXXYZacdccbbbadYabdafbcdbaZ.s.XTTfkfWheJZnnolTT.4. YZgbURSPUZXWPGOPKGNWddVKPWejebZcWUeleaYYaaYbcZVTVYYUQJKX.1c.XXXXYZabccbbbZZbbZaaZaYWWYYZ.s.XURVbYSSUUWjlhhZVXYYY YZheVUSRVcYSLDOOJCLTccVKOUWZYXYaWUey0fVTWXWWYdbYXfhZRHIX.1c.XWWXYYZacdZbcTQadRTbMUbRQTX.t.XTLKbaNNPfNYgLjeTVYYY YZhhYYWUWYYPJGOQDCFSfeYQRWWVTQUaXUbqxqbTUURRPZfaZdfZNIIX.1d.XWWVYZabdabZcYTaZXedffgX.v.XUMGdjLGMQMLjZamVXYYY YZhjhfiieZVOIINMBCDSlhaTSYbYPJScdTbktsleUUTRLSYabcZUKIIX.1d.XXXVYYZbcdcbbcacdcccabebX.u.XUOGUngHLSNFRiNkc.4. YZhjifhhbZSMKIKKEBDQlmcUSZbWMJQchXXepqmfcWUVUVYZihaTJIJX.1e.XXXXYTNWddabbbUYYcbdeddXX.t.XUNHMllTGSRTFhVbcXYYY YZffdecbbVQLJHIHBBDQkpfXTYaXKNUbkYVYhjiilZTXaZYYghdVJIIW.1g.XYYYUITafYbabbYccZZYcZX.t.XTKFKkkiXLJWDTaTg.4. YZedbbccaXSMKHHCABDQjshZVUWVLPUbpbVVacegmiSLTWWYaZaXJIIS.1e.ZZ.4.ZbXIOdfcbcaZZdeddcZ.t.XTLGPikigRHcRLcOhZYYY YZhjfbaddbWQLHAAABIRhwleZTNKKVbitlXXadebgnaSRLVYXWTMIIIJW.1c.ZaaZYYYZbdeUDQfdcccccddcbZ.t.XSKFITgdbKAQbPeHeaYYY YZhjidYXbZZRLCAAAENUevlkdOJKKRaiqtaXfehbcmlegbWaaYPIIIIIKW.1b.abbaZYYZbdecWSSWYaccccccbZ.t.XUOMQdjhfZQRRSYUdbYYY YZhjjdWUYaaPFADDDJNUdppmdMJKKNXenpgXmgeYYemffgeUbfZOJJJNNKW.1a.accbZYYZbdddfcJLdSdccccbb.v.VRQSfihebYWGBbEbbYYY YYgjfcWUWZaREADDJKNSahfhcNKKKLUckphYegYVUXbaadbWXcdYTQMPRLKW.19.acdbZYYZbedccdgQNSXdcccbbZ.u.XTTQPigeQTZXGZOcaYYY YYfjgaQQWacTDAADIJMRZjceeSKKKKSZhwteYbUQSXbdXcdcdXabYVSOLJJKU.18.addbZYYacedcccdfTKLbdccbbZ.t.XVPOQQigbMYZZEQJcaYYY YYfkjaVSWYWNCAAABDLPWaVVXPKKKLQWcluzjYPKRZbaXTRXcaabaXVTOJJJJP.17.addbZYYbdfedcccceZJMfcbbaa.t.XVPLTbigeXaaaGEKcaYYY YYhkkkgbYYYQFECABCIOUaYRLJKKLLLPUYi1yaLKTdfaYULQYccdbYZYTKJJKKU.16.addaZXSbeffedccccebRQdcbaa.t.XUPMWkigXRbaZBAQdaYYY YYgkllmibVZTJMMDBKNPTXVOIMRNLLLLLOXiyiRKObfYbbWXcefggeccWLKLLLOX.15.XdcaZZacegecacbcbcceSUcba.u.XVPNSVihXcbbbQATdZYYY YYejklmiaTYSLTZQLMNQUYWOMWedTNMTSSVaqvePOWaepvuuwvwxyzxulYUUVVVWX.14.WabaaacdfhjjgfXZbcbcdZbbaa.t.XVPMSijhcdcccYAbaaYYY YYagllicWRROOTYXTRQSUVTRTZikcVPOORUYejhZUUWbhnmklmlkkmljfaWVWWWWXX.13.VUZaabdfghcchhfedccbbcaaaZZ.s.XVQQZkideedcdUNVXXYYY YYWchifZUQOLLRWYXVRPRRNKRXjuhVMMMMMOWfrcSOSWcjiYafcYYaabcZWWXXXXXX.13.VOLacdfghaKMkcfgfdccbbaUaZZ.s.XUQMelaKTedddJHeSUYYY YXTagheYSOLJKQWYWQONPOIINUd1lWMMMNNMNXgYPNVZfrtaWdfabbZYZXXX.18.XVQMNTcdTPLHGjfSVWddaccbZaZ.t.XWTUjlfIZcZeefgiYWYYY YYUclmiZTPKIJPVYWQNLPNIIMVbtsbRMNNNNMNPNNVYcpzxqiiohgijfdZYX.18.XUNLOGHIILUXIPjjaVbedabbaaZZ.t.WTciiWRgOdfghijS.4. YYWgnnlaTOJIIOWZYQMFNQJJKVdqugXQNNNNNNNNRXYahkmpnnnkcchifbZ.19.XUNFFKIJNPflcKOgkZgfcdZaaaZZ.t.WWimWQhXWgfgijZPZYYY YYYenolZSNJIINWaYQNGIQOJKTby2hXSOOOONNNUXafhdXafglifbbefdcb.1a.UPJJQKIMJLSdgZUXZgeXcdcXaZZ.t.XYikOWfOhhbhgjOS.4. YZekooiaTOJIINWaZSOKHLPJKNXhkaQNOOOOOOPWZemqjbZbZfhaYaddcab.1a.WQPPaVKJIEFHSejhjkkhfdcaaZZ.t.XYhbJgVfiihgfiIQ.4. YZeiklibUOJIJMUZaVPNHJRMKNVWRONOOPPROPSXafmpmhggcagaZbedcca.1a.XRSONPHDIIEACBGGFJPbabdcYZZ.u.VedOZejgfeddfbQXYYY YYaabeheYRMKKNSXYVROHILKKMSTONNOPPPSXYZacfkqrmigebZXYadcbbaZ.19.abdgihaPMOQQPRTTRRUWXYZYYZZ.t.ZbddcdfedccbbbbZ.4. YZhjiillfXOLLNSZaXRNHIJKKLMNNNOOPPQXacdefigv0wrjhbWVXcfcabaZ.19.bdgklllSMPWdhijjhdhgeed.y.abbdccbbbaaaaaaZYYY YZmqnilrpdQLMOUabXQIIJJKLLMONOOPPQQZbdgiimdguwurgaVNQXbaZZaZ.19.bdgklllTTSPKMSUWYcllifecba.v.ZZaaaaaaYZZZZZZZYYY YZnrrrsssjVMLOTYZUPHIJKKLMMNOOOPQRTZbdgnmgaZgttldXVTNQWXXX.1b.bdgklllRUcdbdNKGISZZhiVdbaZ.y.ZZZXWZZZZZZZYYY YZnromrtqjYNKMPSSPJHIJKLLMNOOOPPQYbehlpkorfcbdnrhbXQNRWWXXX.1a.bdfjklkRUTWSfkUVPTRNTVWfcaZ.y.ZZZYZ.a. YZosssstriWOLMNOMHHIJJKLMMNOOPPQQTZdkpojfjjfhddgifeeZXXZYYZ.1a.bcfjkkjSbcbdYjlgQVfjWLNWbaZ.r.X.l. YZpttoigdWQNLMMLGGHIJKLLMNNOOPPQRRSTWZababedeeccddfhifccaaZZ.19.acfjjkhPVZbahfmlYUkjkgcTWZZ.1d. YZouupfZUOMLMMNOIHIJJKLMMNPOPPQRRSSSSSSSTZcdbaZZachkjiedbaZZ.19.aceijjfRVUTVSQfjlhkihiiecaZ.1d. YZmuuriaTOMMMNOOLIIJKLLMNNOPPQUWXXXXXXVSSSUUUUTTWYbgllidaZZ.1a.abeijjjdbZXXZbYYYVXcggedcaZ.1d. YZksrmfXRNMJMOOPOLJKKLMMNOOPUX.9.VSSSSSRRRQQSZjsmcaZ.1b.abdiijhfeYXRclTVaKKOcfYcaZ.1e. YYgkifcYTPNHGMOPJIJKLLMNNOPW.b.XTSSSSSWXUQQQYiqdZaZ.1a.ZadhieSRQOVfXUWgdecYVTVabaZ.1d. YZimjgdZWTQOOMMOPJKKLMMNOQX.d.UTSSSVaZTRQQRYacYV.1b.ZacghTTUaZXaUVdfZacfeaZaYZ.1e. YZoxskfaXWTQOHHIKKKLMMNPV.f.XTSSSTUSRRRQSXRSTTVW.1a.ZbghWbUVRTUQZYbddcdeaYbaZX.1d. YZlssngbXVSQMIIIJKLLMOV.j.WTSSSSSRRRRRRSTUVWX.1a.bfhfUTUXZPXdWYOYbddgeYYZ.1e. YZipsohbVROKIIJJKKLPV.n.VTSSSRRRRRRSTUVWX.1a.afgRRTReYbdddcVdWddfgebaX.1d. YYekjgdXTQJIJJJKKOV.q.WTSSSRRRRRSTUVWX.1a.aebdhihgedccccccXadffecaX.1d. YYWXXXVTRMJJKKKMV.t.WTSSSRRRRSTUVWX.19.XZegcYZabccccbbbbbcdeddbZ.1e. YYXWWVTSMJKKLNV.w.XTSSSSSSSTUVWX.19.XZcVXPXdWbdccXbbbbcddccbZW.1d. YYWWVUTTPLLOU.10.VSSSSSSTUVWX.1a.ZadaYaaObfecbbbbbcceeecYX.1d. YYVTQONNPUX.13.VSSSSTTUVWX.1a.aeggdeZLSTSNacbbbccdedcaX.1d. YXRQUXX.18.TSSSTTUVWX.1a.ZZgecceTaWSOXXaZcccdddca.1e. YYX.1c.VSSSTTUVWX.1a.XTedcbccdddedaXWXbbdddcaZ.1d. .1g.TSSTTUVWX.1a.PdddbZbbbbccccccbdYedccaZ.1d. .1g.WSSTTUVWX.1a.RffcbbbbcccccccddddeedcaZ.1d. .1h.USTTUVWX.18.ZZbeecbbccacdddddddeeeddcaZ.1d. .1h.USTTUVWX.18.ZXYcecacTWLXcXegfcffgeTeb.1f. .1g.WSSTTUVWX.18.ZZZgfdcbbdRadQJZZghgifdfc.1f. .1g.TSSTTUVWX.18.abccbddZYfVdgYSNKLQejhjgdaZ.1d. .1f.XTSSSTUVWX.18.abWcgeeeebeffgfaPDFFSfghdaZ.1d. .1f.XTSSSTUVWX.18.aadgfddecdeZffggfaMESUUZZZZ.1d. .1f.XTSSSTUVWX.18.abeggfddddddeefffffKdgiheaXX.1c. .1f.XTSSSTUVW.19.aaYYfdONNYcccddeeefdWQghebXX.1c. .1f.XTSSSTUUW.19.acegffeddccbbbbcbbcdceggfb.1e. .1f.XTSSSTTUX.19.adfgTggfedQQTaaaaZZYZfcabaXX.1c. .1f.XTSRSTTU.1a.XdfgTaghgfYXTRYZZZZHaffecUVX.1c. .1f.XTSRSTTU.1a.ZdfdaTWehhgddZVXYYVNadddbSVX.1c. .1f.XTSRSTTU.1a.adffQhUajihhfecaZXWXZbccXSVX.1c. .1f.XTSRSSTV.1a.adghKiiijihYXYdbaWSQWZabWSVX.1c. .1f.XVUUUTUV.1a.adddOdeaYcUPPZYXTJIGJMYXPRVX.1c. .3c.XXXXXXXXXXX.1e. .51.'
const LETTERS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-'
const leans=()=>Float32Array.from(LEANS.split(' ').flatMap(row=>row.split('.').flatMap((s,i)=>i%2?Array(parseInt(s,36)).fill(0):Array.from(s,l=>(LETTERS.indexOf(l)-24)*Math.PI/90))))

// The place of x on a smooth line through evenly spaced points: the first of its
// four neighbours and what each of them counts for. The line has a sharp bend at
// 'ridge'.
export function among(x,last,ridge=-1){
  const i=Math.min(Math.floor(x),last-1),f=x-i,n=[Math.max(i-1,0),i,i+1,Math.min(i+2,last)]
  const w=[f*(-.5+f*(1-.5*f)),1+f*f*(1.5*f-2.5),f*(.5+f*(2-1.5*f)),f*f*(.5*f-.5)]
  if(i===ridge){w[1]+=2*w[0];w[2]-=w[0];w[0]=0}
  if(i+1===ridge){w[2]+=2*w[3];w[1]-=w[3];w[3]=0}
  return [n,w]
}
// The gathers of the hem, stronger where the cloth is pushed together.
const gathers=u=>{const x=u*WIDE;return (Math.sin(x*171+Math.sin(x*23)*3.3+Math.sin(x*61))*(.55+.45*Math.sin(x*37+1.3))+.5*Math.sin(x*83+1))*(u>.4?1:.3)}
// The cloth, drawn finer than its net. x runs along the rod and -z to the north.
// It starts behind the rod, goes over it as a hem and then hangs down in front.
const HEM=.0125,round=[-.026,-.0195,-.0125,-.0045,0,.0045,.0125,.0195,.0275]
function weave(T,across,down){
  const rows=[...round.map(d=>d/TALL),...Array.from({length:down},(_,j)=>.03+.97*(j+1)/down)]
  const wide=across+1,count=wide*rows.length,place=new Float32Array(count*3),uv=new Float32Array(count*2),index=new Uint32Array(across*(rows.length-1)*6)
  const columns=Array.from({length:wide},(_,i)=>among(i/across*30,30,17)),gather=Array.from({length:wide},(_,i)=>HEM*(1+.16*gathers(i/across)))
  const fine=[ALONG,DOWN,OUT].map(t=>t.map(r=>Float32Array.from(columns,([n,w])=>(r[n[0]]*w[0]+r[n[1]]*w[1]+r[n[2]]*w[2]+r[n[3]]*w[3])*.001)))
  let at=0
  rows.forEach((v,j)=>{
    const deep=Math.abs(v)*TALL,[n,w]=among(v<0?0:v*13,13),[a,d,o]=fine.map(t=>n.map(k=>t[k])),sum=(r,i)=>r[0][i]*w[0]+r[1][i]*w[1]+r[2][i]*w[2]+r[3][i]*w[3]
    for(let i=0;i<wide;i++){
      const k=j*wide+i,r=gather[i],roll=deep<HEM*2.1?Math.sqrt(Math.max(0,r*r-(deep-HEM)**2)):0
      place[k*3]=sum(a,i);place[k*3+1]=-sum(d,i)+(v<0?-deep:0)+(j<9?r-HEM:0);place[k*3+2]=-sum(o,i)+(v<0?roll+.0008:-roll)
      uv[k*2]=i/across*WIDE;uv[k*2+1]=(1-Math.abs(v))*TALL
      if(i<across&&j<rows.length-1){index[at++]=k;index[at++]=k+1;index[at++]=k+wide;index[at++]=k+1;index[at++]=k+wide+1;index[at++]=k+wide}
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(place,3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(count*3),3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(index,1))
  face(g,wide)
  return {g,rows,wide}
}
// Which way each point of the cloth faces, from its neighbours in the net.
function face(g,wide){
  const p=g.attributes.position.array,n=g.attributes.normal.array,count=p.length/3
  for(let k=0;k<count;k++){
    const i=k%wide,l=(i?k-1:k)*3,r=(i<wide-1?k+1:k)*3,u=(k>=wide?k-wide:k)*3,d=(k<count-wide?k+wide:k)*3
    const ax=p[r]-p[l],ay=p[r+1]-p[l+1],az=p[r+2]-p[l+2],bx=p[d]-p[u],by=p[d+1]-p[u+1],bz=p[d+2]-p[u+2]
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,s=1/(Math.sqrt(x*x+y*y+z*z)||1)
    n[k*3]=x*s;n[k*3+1]=y*s;n[k*3+2]=z*s
  }
  g.attributes.normal.needsUpdate=true
}
// Thirteen stripes and fifty stars. Colours are what the cloth throws back.
const WHITE=[.385,.38,.37],RED=[.245,.026,.038],BLUE=[.034,.042,.094],FIELD=[WIDE*.4,TALL*7/13]
function paint(T,size){
  const c=document.createElement('canvas'),k=size/WIDE,at=(x,y,w,h)=>g.fillRect(x*k,y*k,w*k,h*k)
  c.width=size;c.height=Math.round(size*TALL/WIDE)
  const g=c.getContext('2d'),ink=rgb=>{g.fillStyle='#'+new T.Color().setRGB(...rgb).getHexString()}
  for(let i=0;i<13;i++){ink(i%2?WHITE:RED);at(0,i*TALL/13,WIDE,TALL/13+.001)}
  ink(BLUE);at(0,0,...FIELD);ink(WHITE)
  for(let row=1;row<10;row++)for(let col=1;col<12;col++)if((row+col)%2===0){
    g.beginPath()
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,r=(i%2?.382:1)*.0282
      g.lineTo((col/12*FIELD[0]+Math.sin(a)*r)*k,(row/10*FIELD[1]-Math.cos(a)*r)*k)
    }
    g.fill()
  }
  // The band at the pole, its two eyelets and the seams.
  at(0,0,.024,TALL)
  ink([.42,.27,.1]);for(const y of [.034,TALL-.028]){g.beginPath();g.arc(.012*k,y*k,.0062*k,0,7);g.fill()}
  g.fillStyle='rgba(0,0,0,.2)';at(.0235,0,.0015,TALL);at(WIDE-.017,0,.0015,TALL)
  for(let i=1;i<13;i++)at(i<8?FIELD[0]:0,i*TALL/13-.0008,WIDE,.0016)
  g.fillStyle='rgba(0,0,0,.35)';at(0,.0262,WIDE,.0014)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  map.repeat.set(1/WIDE,1/TALL)
  return map
}
// The creases as small slopes, for the light. Each point leans toward the Sun of
// the photographs, or away from it, by the angle that explains its brightness.
const SUNWARD=[.898,.247,.364]
function crease(T,w){
  const h=Math.round(w*TALL/WIDE),lean=leans(),data=new Uint8Array(w*h*4)
  // Which way that is on the cloth itself, at each knot of the net.
  const way=[new Float32Array(434),new Float32Array(434)]
  for(let r=0;r<14;r++)for(let c=0;c<31;c++){
    const share=(r0,c0,r1,c1)=>{const d=[ALONG,DOWN,OUT].map(t=>t[r1][c1]-t[r0][c0]);return (d[0]*SUNWARD[0]-d[1]*SUNWARD[1]+d[2]*SUNWARD[2])/Math.hypot(...d)}
    const a=share(r,Math.max(c-1,0),r,Math.min(c+1,30)),b=share(Math.min(r+1,13),c,Math.max(r-1,0),c),l=Math.hypot(a,b)||1
    way[0][r*31+c]=a/l;way[1][r*31+c]=b/l
  }
  // The gathers of the hem run down into the cloth below it.
  const hem=Float32Array.from({length:w},(_,i)=>(gathers((i+1)/w)-gathers(i/w))*.0021*w/WIDE)
  const mix=(a,o,s,i,f,e)=>(a[o+i]*(1-f)+a[o+i+1]*f)*(1-e)+(a[o+s+i]*(1-f)+a[o+s+i+1]*f)*e
  for(let j=0,k=0;j<h;j++){
    const y=1-(j+.5)/h,b=y*104,m=Math.min(Math.floor(b),103),B=y*13,M=Math.min(Math.floor(B),12),near=y<.15?Math.exp(-Math.max(0,y*TALL-.02)/.026):0
    for(let i=0;i<w;i++,k+=4){
      const x=(i+.5)/w,a=x*180,n=Math.min(Math.floor(a),179),A=x*30,N=Math.min(Math.floor(A),29)
      const s=Math.tan(mix(lean,m*181,181,n,a-n,b-m)),p=s*mix(way[0],M*31,31,N,A-N,B-M)-hem[i]*near,q=s*mix(way[1],M*31,31,N,A-N,B-M),l=127/Math.sqrt(p*p+q*q+1)
      data[k]=p*l+128;data[k+1]=q*l+128;data[k+2]=l+128;data[k+3]=255
    }
  }
  const map=new T.DataTexture(data,w,h);map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true
  map.repeat.set(1/WIDE,1/TALL);map.anisotropy=4;map.needsUpdate=true
  return map
}
// Stuff that was crumpled is made of small flat pieces with sharp edges between
// them. This makes a tile of such pieces, as slopes. A layer is [pieces across, pieces
// up, slope]. What is shown of this size is only alike: the photographs do not reach
// so far.
export function crumple(T,n,layers,seed=1){
  const roll=dice(seed),slope=new Float32Array(n*n*2),data=new Uint8Array(n*n*4)
  for(const [a,b,steep] of layers){
    // Each piece has a middle and a lean of its own, and is a little hollow.
    const pieces=Float32Array.from({length:a*b*4},(_,i)=>i%4<2?roll():(roll()-roll())*1.7)
    for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=2){
      const x=i/n*a,y=j/n*b,I=x|0,J=y|0;let near=9,at=0,ex=0,ey=0
      for(let v=J-1;v<J+2;v++)for(let u=I-1;u<I+2;u++){
        const c=((v+b)%b*a+(u+a)%a)*4,dx=x-u-pieces[c],dy=y-v-pieces[c+1],d=dx*dx+dy*dy
        if(d<near){near=d;at=c;ex=dx;ey=dy}
      }
      slope[k]+=(pieces[at+2]+ex)*steep;slope[k+1]+=(pieces[at+3]+ey)*steep
    }
  }
  for(let k=0;k<n*n;k++){const p=slope[k*2],q=slope[k*2+1],l=127/Math.sqrt(p*p+q*q+1);data[k*4]=p*l+128;data[k*4+1]=q*l+128;data[k*4+2]=l+128;data[k*4+3]=255}
  const map=new T.DataTexture(data,n,n);map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
  return map
}
// The folds throw shadows on each other from a hand's breadth away. The shadow
// map of the site has one point for each centimetre or more, so the cloth has a
// finer one of its own, a metre wide, drawn only when the cloth or the Sun moved.
function foldShade({T,renderer,sun},cloth,wide){
  const size=new T.Vector4(.98,1.3,2.2,1.3/wide),from=new T.Matrix4(),half=new T.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1)
  const depth=new T.DepthTexture(wide,wide,T.UnsignedIntType);depth.minFilter=depth.magFilter=T.NearestFilter
  const target=new T.WebGLRenderTarget(wide,wide,{depthTexture:depth,minFilter:T.NearestFilter,magFilter:T.NearestFilter,format:T.RedFormat,type:T.UnsignedByteType,generateMipmaps:false})
  const view=new T.OrthographicCamera(-size.x/2,size.x/2,size.y/2,-size.y/2,0,size.z),plain=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
  const twin=new T.Mesh(cloth.geometry,plain),box=new T.Scene(),middle=new T.Vector3(),side=new T.Vector3();box.add(twin)
  box.matrixWorldAutoUpdate=false;twin.frustumCulled=false
  return {
    uniforms:{foldDepth:{value:depth},foldFrom:{value:from},foldSize:{value:size}},
    draw(){
      cloth.updateWorldMatrix(true,false);twin.matrixWorld.copy(cloth.matrixWorld)
      cloth.localToWorld(middle.set(.62,-.44,-.12))
      side.set(0,1,0).cross(sun.direction).normalize()
      view.up.crossVectors(sun.direction,side);view.position.copy(middle).addScaledVector(sun.direction,size.z/2);view.lookAt(middle)
      view.updateMatrixWorld();from.copy(half).multiply(view.projectionMatrix).multiply(view.matrixWorldInverse)
      const before=renderer.getRenderTarget(),auto=renderer.autoClear
      renderer.setRenderTarget(target);renderer.autoClear=true;renderer.render(box,view)
      renderer.setRenderTarget(before);renderer.autoClear=auto
    },
    dispose(){target.dispose();depth.dispose();plain.dispose()}
  }
}
// Nylon that lay folded is full of fine creases: long thin lines at which the cloth
// turns over. This is a tile of them, a foot wide, as slopes that repeat. What is
// shown of this size is only alike, for the photographs do not reach so far.
const TILE=.31
function wrinkle(T,n){
  const roll=dice(5),height=new Float32Array(n*n),slope=new Float32Array(n*n*2),data=new Uint8Array(n*n*4),soft=f=>f*f*f*(f*(f*6-15)+10)
  // Smooth noise that repeats after a by b steps.
  const noise=(a,b)=>{
    const g=new Float32Array(a*b*2);for(let i=0;i<g.length;i+=2){const t=roll()*Math.PI*2;g[i]=Math.cos(t);g[i+1]=Math.sin(t)}
    return (x,y)=>{
      x=(x+1)*a;y=(y+1)*b;const i=x|0,j=y|0,f=x-i,h=y-j,l=i%a*2,r=(i+1)%a*2,d=j%b*a*2,u=(j+1)%b*a*2,s=soft(f),e=soft(h)
      return ((g[d+l]*f+g[d+l+1]*h)*(1-s)+(g[d+r]*(f-1)+g[d+r+1]*h)*s)*(1-e)+((g[u+l]*f+g[u+l+1]*(h-1))*(1-s)+(g[u+r]*(f-1)+g[u+r+1]*(h-1))*s)*e
    }
  }
  const east=noise(4,4),north=noise(4,4),a=noise(3,8),b=noise(6,16),c=noise(13,31)
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const x=(i+.5)/n,y=(j+.5)/n,p=east(x,y)*.1,q=north(x,y)*.1
    height[k]=Math.abs(a(x+p,y+q))**.8+.55*Math.abs(b(x+1.3*p,y+1.3*q))**.8+.25*Math.abs(c(x+1.6*p,y+1.6*q))**.8
  }
  let all=0
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=2){
    slope[k]=height[j*n+(i+1)%n]-height[j*n+(i+n-1)%n];slope[k+1]=height[(j+1)%n*n+i]-height[(j+n-1)%n*n+i];all+=slope[k]**2+slope[k+1]**2
  }
  // A quarter of the full range is the usual slope.
  const usual=127/4/Math.sqrt(all/2/(n*n))
  for(let k=0;k<n*n;k++){for(let i=0;i<2;i++)data[k*4+i]=clamp(slope[k*2+i]*usual,-127,127)+128;data[k*4+3]=255}
  const map=new T.DataTexture(data,n,n);map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
  return map
}
// The tile is laid on twice, at two angles and in two sizes, so that its creases cross
// and nobody sees it repeat. Where the cloth is badly creased they are deeper.
const small=`
  {
    vec2 at=vMapUv*vec2(${(WIDE/TILE).toFixed(4)},${(TALL/TILE).toFixed(4)}),fine=foldFine(at,.9945,-.1045)+.7*foldFine(at/1.61,.682,.7314);
    fine*=.053+.41*min(.6,length(mapN.xy/normalScale)/max(mapN.z,.2));
    normal=normalize(normal+tbn*vec3(fine*vec2(${(WIDE/TALL).toFixed(4)},1.),0.));
  }
`
const fold=`
  uniform sampler2D foldTiny;
  vec2 foldFine(vec2 p,float c,float s){vec2 q=texture2D(foldTiny,vec2(p.x*c-p.y*s,p.x*s+p.y*c)).xy*8.-4.016;return vec2(q.x*c+q.y*s,q.y*c-q.x*s);}
`
const lit=`
  uniform sampler2D foldDepth;uniform mat4 foldFrom;uniform vec4 foldSize;
  float foldCast(vec3 at,vec3 face){
    float slope=1.-dot(face,moonSun);vec3 p=at+face*(.0015+.003*slope);
    return moonCast(foldDepth,(foldFrom*vec4(p,1.)).xyz,foldSize,.002+.005*slope);
  }
  // Another person between the Sun and the cloth.
  float foldPerson(vec3 at){return moonCast(moonMoving,(moonMovingFrom*vec4(at,1.)).xyz,moonMovingSize,.02);}
`
const first=`
  vec3 foldFace=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
  foldFace*=dot(foldFace,moonSun)<0.?-1.:1.;
  float foldOpen=foldPerson(moonAt),foldLit=foldCast(moonAt,foldFace);
  // A crease that turns away from the Sun lies in the shadow of its own crest.
  float foldLean=dot(inverseTransformDirection(normal,viewMatrix),moonSun)*sign(dot(inverseTransformDirection(nonPerturbedNormal,viewMatrix),moonSun));
  float foldLee=smoothstep(-.045,.035,foldLean);
`
// Nylon this thin lets part of the light through. From the shaded side the stripes
// glow, and there the sewn stars are darker than white and duller than the blue.
// A shadow that one fold throws on another is never black. It is about a quarter as
// bright as the open cloth and reddish, for that light has come through the stripes.
// These shares were measured on the three photographs.
const glow=`
  {
    vec2 cloth=vMapUv;
    float lean=dot(inverseTransformDirection(normal,viewMatrix),moonSun);
    // Cloth is never flat, so even edge-on it catches some light on either side.
    float wide=sqrt(lean*lean+.007),front=.5*(wide+lean),back=.5*(wide-lean);
    float inField=step(cloth.x,.4)*step(6./13.,cloth.y),star=clamp((diffuseColor.r-.05)/.3,0.,1.);
    vec3 through=mix(pow(diffuseColor.rgb,vec3(1.1))*vec3(.62,.50,.50),mix(vec3(.010,.023,.064),vec3(.028,.026,.042),star),inField);
    float edge=abs(fract(cloth.y*13.+.5)-.5)/13.;
    through*=1.-.4*(1.-inField)*(1.-smoothstep(.0012,.003,edge));
    through*=1.-.55*smoothstep(.970,.973,cloth.y);
    through*=1.-.4*step(.989,cloth.x)-.6*step(cloth.x,.0155);
    vec3 dim=(vec3(.27,.13,.14)*(1.-foldLit)+vec3(.15,.125,.13)*foldLit*(1.-foldLee))*(1.-.4*inField)*max(wide,.36);
    outgoingLight+=foldOpen*((diffuseColor.rgb*(front-max(lean,0.))+through*back)*foldLit*foldLee+mix(through,diffuseColor.rgb,smoothstep(-.12,.12,lean))*dim);
  }
`

// What was touched swings on, because there is no air to stop it. Each entry is
// [cycles in a second, share lost in each radian, furthest reach].
export function swings(list){
  const parts=list.map(([rate,loss,limit])=>({w:rate*2*Math.PI,loss,limit,x:0,v:0}))
  return {
    parts,
    still:()=>parts.every(p=>p.x===0&&p.v===0),
    stop(){for(const p of parts)p.x=p.v=0},
    // Small steps, so that the swing neither grows nor dies by reckoning.
    step(dt,least){
      const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n
      for(let i=0;i<n;i++)for(const p of parts){
        p.v-=(p.w*p.w*p.x+2*p.loss*p.w*p.v)*h;p.x+=p.v*h
        if(Math.abs(p.x)>p.limit){p.x=Math.sign(p.x)*p.limit;p.v*=.6}
      }
      if(parts.every((p,i)=>Math.abs(p.x)+Math.abs(p.v)/p.w<least[i]))this.stop()
    }
  }
}
// Calls hit(dx,dz,speed) when a visitor walks into the thing at (x,z) with radius r.
export function bump({x,z,r},hit){
  let near=null,closing=0,wait=0
  return (dt,here)=>{
    wait-=dt
    if(!here){near=null;return}
    const dx=x-here.x,dz=z-here.z,d=Math.hypot(dx,dz)
    if(near!==null&&dt>0&&d<3){
      // Boots stop at a post, so the speed just before is what counts.
      const speed=(near-d)/dt,most=Math.max(speed,closing)
      if(d<r+GIRTH+.02&&wait<=0&&most>.12&&most<8){hit(dx,dz,most);wait=.7}
      closing=speed
    }
    near=d
  }
}


// Near the eye the ground is drawn with small relief that ground.height leaves
// out. What lies on it asks for the drawn height, and lifts itself a little
// toward the eye, because the drawn ground is coarser farther away.
export function floor({field,regolith}){
  return {uniforms:field?regolith.uniforms:{},code:(field?`
    uniform sampler2D nearHeight,midHeight;uniform vec4 nearAt,midAt;uniform float nearDatum,midDatum;
    ${heightCode}
    float moonFloor(vec2 p,float coarse){
      vec2 m=abs(p-midAt.xy)/midAt.z,n=abs(p-nearAt.xy)/nearAt.z;
      float h=moonShape(p).x,mk=1.-smoothstep(.38,.46,max(m.x,m.y)),nk=1.-smoothstep(.36,.43,max(n.x,n.y));
      if(mk>0.)h=mix(h,textureLod(midHeight,(p-midAt.xy)/midAt.z+.5,0.).r+midDatum,mk);
      if(nk>0.)h=mix(h,textureLod(nearHeight,(p-nearAt.xy)/nearAt.z+.5,0.).r+nearDatum,nk);
      return h;
    }`:'float moonFloor(vec2 p,float coarse){return coarse;}')+`
    vec4 moonLift(vec4 seen){
      vec4 a=projectionMatrix*seen,b=projectionMatrix*(seen+vec4(0.,0.,min(.07,.002+.0024*length(seen.xyz)),0.));
      return vec4(a.xy,b.z/b.w*a.w,a.w);
    }`}
}
// A pole is thinner than a point of the site's shadow map. So its shadow is a strip
// laid on the ground: sharp at the foot, and softer and paler the farther it falls,
// because the Sun is half a degree wide. Where the Sun is hidden already it adds
// nothing. Each line is {points,r}, with r half its width in metres and, if it
// fades at the ends, dim: a share for each point. A line that is off throws none.
// Far away it is thinner than a point of the picture. There it is drawn as wide as
// one and as much paler, or it would break up into dots.
export function strips(kit,lines){
  const {T,ground,sun,bare}=kit,{uniforms,code}=floor(kit),count=lines.reduce((s,l)=>s+l.points.length,0)
  const place=new Float32Array(count*12),dark=new Float32Array(count*12),core=new Float32Array(count*16),index=[],geometry=new T.BufferGeometry()
  let from=0
  for(const {points} of lines){
    for(let i=0;i<points.length-1;i++)for(let j=0;j<3;j++){const k=(from+i)*4+j;index.push(k,k+1,k+4,k+1,k+5,k+4)}
    from+=points.length
  }
  geometry.setAttribute('position',new T.BufferAttribute(place,3));geometry.setAttribute('dark',new T.BufferAttribute(dark,3));geometry.setAttribute('core',new T.BufferAttribute(core,4));geometry.setIndex(index)
  const material=new T.ShaderMaterial({
    uniforms:{...uniforms,...sun.uniforms},defines:{SEARCH:3,TAPS:4},transparent:true,depthWrite:false,side:T.DoubleSide,
    // core: the middle of the strip and the way it runs. dark: how dark it is, and the
    // step from the middle to the edge.
    vertexShader:`attribute vec4 core;attribute vec3 dark;uniform float moonShare,moonSunTangent,moonSunHalf;varying float deep;varying vec3 moonAt;${code}${kit.field?stayCode:''}
      vec2 seen(vec2 p){vec4 q=viewMatrix*vec4(p.x,position.y,p.y,1.);return q.xy/max(-q.z,.01);}
      void main(){
        vec2 a=seen(core.xy),u=seen(core.xy+core.zw*.2)-a,v=seen(core.xy+dark.yz)-a;
        float wide=abs(u.x*v.y-u.y*v.x)/max(length(u),1e-6),k=clamp(.0006/max(wide,1e-6),1.,20.);
        vec2 p=core.xy+(position.xz-core.xy)*k;
        moonAt=vec3(p.x,moonFloor(p,position.y)+.002,p.y);deep=dark.x/k*moonShare;gl_Position=moonLift(viewMatrix*vec4(moonAt,1.));
        ${kit.field?'deep*=stays(p,0.);if(moonSunTangent<.16)deep*=smoothstep(-moonSunHalf,moonSunHalf,moonSunTangent-moonShape(p).y);':''}
      }`,
    fragmentShader:`varying float deep;varying vec3 moonAt;uniform vec3 moonSun;${shadowCode}
      void main(){gl_FragColor=vec4(0.,0.,0.,.95*clamp(deep,0.,1.)*moonEclipse(moonAt,vec3(0.,1.,0.),moonSun));}`
  })
  const mesh=new T.Mesh(geometry,material);mesh.name='thin shadows';mesh.renderOrder=1;mesh.frustumCulled=false;bare.add(mesh)
  const way=new T.Vector3(),side=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3()
  const drop=(at,l)=>{let k=0;for(let i=0;i<4;i++)k=Math.max(0,(at.y-ground.height(at.x-l.x*k,at.z-l.z*k))/l.y);return k}
  return {
    mesh,lines,
    // Lays the strips anew. 'where' takes the points to the site, if they are not there yet.
    lay(where){
      const l=sun.direction;let o=0
      for(const {points,r,dim,off} of lines){
        points.forEach((point,i)=>{
          way.subVectors(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)]);p.copy(point)
          if(where){p.applyMatrix4(where);way.transformDirection(where)}
          side.crossVectors(way,l);if(side.lengthSq()<1e-6*way.lengthSq())side.set(-l.z,0,l.x);side.normalize()
          const blur=Math.max(drop(p,l)*(sun.uniforms.moonSunHalf?.value??WIDTH/2),.0006),a=off?0:Math.min(1,r/blur)*(dim?dim[i]:1),wide=r+blur,first=o*3
          for(let j=0;j<4;j++,o++){
            q.copy(p).addScaledVector(side,(j<2?-1:1)*(j%3?Math.abs(r-blur):wide))
            const k=drop(q,l);place[o*3]=q.x-l.x*k;place[o*3+2]=q.z-l.z*k;place[o*3+1]=ground.height(place[o*3],place[o*3+2]);dark[o*3]=j%3?a:0
          }
          const x=way.x-l.x*way.y/l.y,z=way.z-l.z*way.y/l.y,n=Math.hypot(x,z)||1,share=Math.max(r,blur)/wide/2
          for(let j=0;j<4;j++){
            const k=first/3+j;core[k*4]=(place[first+3]+place[first+6])/2;core[k*4+1]=(place[first+5]+place[first+8])/2;core[k*4+2]=x/n;core[k*4+3]=z/n
            dark[k*3+1]=(place[first+9]-place[first])*share;dark[k*3+2]=(place[first+11]-place[first+2])*share
          }
        })
      }
      for(const name of ['position','dark','core'])geometry.attributes[name].needsUpdate=true
    },
    dispose(){bare.remove(mesh);geometry.dispose();material.dispose()}
  }
}
// The same trouble with the rods themselves: a point of the picture as wide as the rod
// takes either its lit or its dark side. So far away a rod gets one light for its whole
// width, the one that falls on something round on average, and stays half a point thick.
export function finer(material){
  const plain=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.onBeforeCompile=(shader,r)=>{
    plain(shader,r)
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed+=objectNormal*max(0.,.0005*distance(cameraPosition,(modelMatrix*vec4(position,1.)).xyz)-.0095);`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {
        vec3 toEye=normalize(vViewPosition),toSun=normalize((viewMatrix*vec4(moonSun,0.)).xyz);
        float c=clamp(dot(toEye,toSun),-.999,.999),part=.25*((PI-acos(c))*c+sqrt(1.-c*c));
        normal=normalize(mix(normal,toSun*part+normalize(toEye-toSun*c)*sqrt(1.-part*part),smoothstep(.5,1.2,length(fwidth(vNormal)))));
      }`)
  }
  material.customProgramCacheKey=()=>key+'|finer'
  return material
}
// The points of a straight line, close enough for its shadow to follow the ground.
export const dots=(a,b,n)=>Array.from({length:n+1},(_,i)=>a.clone().lerp(b,i/n))

export function create(kit){
  const {T,quality,ground,matter,patch,standing,sun,reduced}=kit
  const [across,down,paper,slopes,fine,tile]={high:[150,58,1536,256,1024,128],medium:[90,34,1024,224,640,96],low:[56,14,512,160,320,64]}[quality]
  const root=new T.Group(),swing=new T.Group();root.name='flag'
  const y=ground.height(FOOT.x,FOOT.z)
  root.position.set(FOOT.x,y,FOOT.z);root.quaternion.copy(stands(T,FOOT,DRAWN));root.add(swing);standing.add(root)

  // Everything is built on the pole, and the pole turns about its foot.
  const top=new T.Vector3(LEAN[0],TOP,LEAN[1]),turn=(90-ROD.bearing)*Math.PI/180
  // The same out here: along the rod, away from it to the north, and points of the pole.
  const facing=(90-FOOT.bearing)*Math.PI/180,axis=[Math.cos(facing),-Math.sin(facing)],north=[-Math.sin(facing),-Math.cos(facing)]
  const pose0=new T.Matrix4().compose(root.position,root.quaternion,root.scale),stood=h=>new T.Vector3(LEAN[0]*h/TOP,h,LEAN[1]*h/TOP).applyMatrix4(pose0)
  const {g:woven,rows,wide}=weave(T,across,down),cloth=new T.Mesh(woven)
  cloth.position.copy(top);cloth.rotation.y=turn;swing.add(cloth)
  const shade=foldShade(kit,cloth,fine),map=paint(T,paper),normalMap=crease(T,slopes),tiny=wrinkle(T,tile)
  // Three.js measures slopes in shares of the longer side, so the shorter one is scaled.
  const nylon=new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(WIDE/TALL,1),roughness:.8,side:T.DoubleSide})
  nylon.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shade.uniforms,{foldTiny:{value:tiny}})
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>'+small)
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>'+fold+lit)
      .replace('#include <lights_physical_fragment>',first+'#include <lights_physical_fragment>')
      .replace('#include <opaque_fragment>',glow+'#include <opaque_fragment>')
  }
  nylon.customProgramCacheKey=()=>'flag'
  patch(nylon)
  // The light of the site with the fine shadow in place of the coarse one.
  const patched=nylon.onBeforeCompile
  nylon.onBeforeCompile=(shader,r)=>{
    patched(shader,r)
    shader.fragmentShader=shader.fragmentShader.replace(/directLight\.color\*=moonEclipse\([^;]*;/,'directLight.color*=foldLit*foldLee*foldOpen;')
  }
  cloth.material=nylon

  // The cloth hangs so close to the pole that its shadow there needs the fine map too.
  const metal=matter({color:0xffffff,metalness:1,roughness:.5,vertexColors:true}),plain=metal.onBeforeCompile
  metal.onBeforeCompile=(shader,r)=>{
    plain(shader,r);Object.assign(shader.uniforms,shade.uniforms)
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>'+lit)
      // Between the blue field and the last stripes the Sun reaches the pole through a gap
      // at the hem that is too small for the net: first dim, then red from the cloth, then
      // bright. How far down each begins was measured on 5874, 5886 and 5905.
      .replace(/directLight\.color\*=moonEclipse\([^;]*;/,`{
        float down=${stood(TOP).y.toFixed(3)}-moonAt.y;
        vec3 gap=mix(mix(vec3(.35)*smoothstep(.435,.455,down),vec3(.32,.17,.19),smoothstep(.505,.515,down)),vec3(1.),smoothstep(.53,.545,down))*(1.-smoothstep(.705,.72,down));
        directLight.color*=max(vec3(foldCast(moonAt,inverseTransformDirection(geometryNormal,viewMatrix))),gap)*foldPerson(moonAt);
      }`)
      // The lit cloth throws some of its light on the side of the pole that faces it.
      .replace('#include <opaque_fragment>',`{
        float to=.5+.5*dot(inverseTransformDirection(normal,viewMatrix).xz,vec2(${axis.map(v=>v.toFixed(3))}));
        outgoingLight+=diffuseColor.rgb*.06*to*to*smoothstep(${(y+1.3).toFixed(3)},${(y+1.6).toFixed(3)},moonAt.y);
      }
      #include <opaque_fragment>`)
  }
  metal.customProgramCacheKey=()=>'flag pole'
  finer(metal)
  const b=gather(T),sides=quality==='low'?8:14
  const tint=(g,rgb)=>{
    const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++)c.set(rgb,i*3)
    g.setAttribute('color',new T.BufferAttribute(c,3));return g
  }
  const gold=[.655,.44,.283],pale=[.55,.44,.33],along=(x,h,z=0)=>new T.Vector3(x,h,z).applyAxisAngle(new T.Vector3(0,1,0),turn).add(top)
  const up=h=>new T.Vector3(LEAN[0]*h/TOP,h,LEAN[1]*h/TOP),dip=ROD.drop,rod=x=>along(x,-.0088-dip*x/ROD.long)
  // The lower half is a little thicker. The upper half stands in it. All three
  // photographs show two bands of it duller and greyer than the rest, each as wide as
  // two hands: perhaps dust from the gloves that pushed it in. The foot is dusty too.
  const dull=[.475,.367,.308]
  for(const [from,to,rgb] of [[-.16,.07,[.30,.24,.18]],[.07,.68,[.49,.392,.278]],[.68,.95,[.429,.367,.342]],[.95,1.07,[.578,.426,.30]],[1.07,1.25,dull]])b.add(tint(bar(T,up(from),up(to),.0125,{sides,closed:false}),rgb),metal)
  b.add(tint(bar(T,up(1.243),up(1.262),.0140,{sides}),dull),metal)
  b.add(tint(bar(T,up(1.25),up(TOP-.05),.0108,{sides}),gold),metal)
  // The hinge on which the rod was folded up, then the rod. The cloth hangs from
  // it by its hem, so it shows only at its end.
  b.add(tint(bar(T,up(TOP-.062),up(TOP+.004),.0150,{sides}),pale),metal)
  b.add(tint(bar(T,rod(-.012),rod(.034),.0115,{sides}),pale),metal)
  b.add(tint(bar(T,rod(.03),rod(ROD.long),.0062,{sides}),gold),metal)
  b.add(tint(bar(T,rod(ROD.long-.008),rod(ROD.long+.004),.0078,{sides}),pale),metal)
  // Two short ties hold the cloth to the pole.
  for(const [x,h,z] of [[.031,-.034,.006],[.012,-.823,.018]])b.add(tint(bar(T,along(-.004,h-.004,.011),along(x,h,z),.0014,{sides:5}),[.45,.43,.38]),metal)
  // The cloth throws its shadow through the map of the site, the pole through a strip.
  b.build(swing,{shadow:false})
  const thin=strips(kit,[{points:dots(up(0),up(TOP-.02),{high:96,medium:64,low:24}[quality]),r:.0118}])

  // How far each point of the cloth goes in its two slow swings: the free lower
  // corner most, the pole side and the hem hardly at all.
  const place=woven.attributes.position,rest=place.array.slice(),far=new Float32Array(place.count),flap=new Float32Array(place.count)
  rows.forEach((v,j)=>{for(let i=0;i<=across;i++){
    const u=i/across,h=Math.max(v,0),k=j*(across+1)+i
    far[k]=h**1.3*(1-(1-u)**2.2);flap[k]=Math.sin(h*Math.PI*1.25)*u*(1-.3*h)
  }})
  // There is no air, so a swing dies away only in the pole, the ground and the
  // cloth itself: the pole in half a minute, the cloth in two. Rates and losses
  // are reckoned from the size and weight of the parts, not measured.
  const swinging=swings([
    [1.35,.009,.022],[1.35,.009,.022], // the pole, to the east and to the south
    [.46,.010,.14], // the pole, about itself
    [.262,.0085,.15],[.71,.010,.07] // the cloth, whole and in a wave
  ]),{parts,still,stop}=swinging,drawn=[0,0,0,0,0],reach=[2,2,1.1,1,1],least=reach.map(r=>.0006/r),light=new T.Vector3()
  let there=false,last=null,bent=false,stale=true
  const lay=()=>{swing.updateWorldMatrix(true,false);thin.lay(swing.matrixWorld)}
  function pose(){
    const [a,c,w,m,n]=parts.map(p=>p.x)
    swing.rotation.set(c,w,-a)
    if(m||n||bent){
      const p=place.array
      for(let k=0;k<far.length;k++)p[k*3+2]=rest[k*3+2]-far[k]*m-flap[k]*n
      place.needsUpdate=true;bent=!!(m||n);face(woven,wide)
    }
    stale=true;lay()
    // The shadow on the ground is drawn again when the cloth has moved two
    // centimetres. Its edge is softer than that.
    const way=Math.max(...parts.map((p,i)=>Math.abs(p.x-drawn[i])*reach[i]))
    if(way>(quality==='low'?.04:.02)||way>0&&still()){parts.forEach((p,i)=>drawn[i]=p.x);sun.touch()}
  }
  // A push toward (x,z). A strength of 1 is a visitor who walks into the pole.
  function nudge(x,z,strength=.5){
    const l=Math.hypot(x,z)
    if(!there||!l||reduced?.())return false
    const s=clamp(strength,0,1.3),e=x/l,o=z/l,side=e*north[0]+o*north[1]
    parts[0].v+=e*s*.10;parts[1].v+=o*s*.10
    parts[2].v+=side*s*.22;parts[3].v+=side*s*.10;parts[4].v+=(side+.3)*s*.09
    return true
  }
  // A shoulder that passes through the cloth takes it along.
  function brush(x,z,vx,vz,dt){
    const dx=x-hang.x,dz=z-hang.z,s=dx*axis[0]+dz*axis[1],n=dx*north[0]+dz*north[1]
    if(s<.12||s>1.3||Math.abs(n)>.3||Math.hypot(vx,vz)>8)return
    const push=(vx*north[0]+vz*north[1])*dt*3.2
    parts[3].v+=push*.5;parts[4].v+=push*.35;parts[2].v+=push*.5
  }
  // Nobody walks through the cloth. Two rails follow the way it hangs, so that the
  // eyes stay in front of it and a shoulder still moves it.
  const hang=stood(1.6),[near,middle,end]=[[.1,.08],[.65,.2],[1.2,.07]].map(([s,n])=>[hang.x+axis[0]*s+north[0]*n,hang.z+axis[1]*s+north[1]*n])
  // Whoever has pushed it reads why it goes on for so long. The same two losses as above.
  const swung=line=>()=>still()?line:'No air slows it down, so it swings on. Only the pole, the ground and the cloth itself bring it to rest.'
  const pole={x:FOOT.x,z:FOOT.z,r:.03},solid=[pole,{from:near,to:middle,r:-.03},{from:middle,to:end,r:-.03}],touched=bump(pole,nudge)
  return {
    nudge,group:root,
    get solid(){return there?solid:[]},
    // Where no stone of ours may lie: x, z and how many metres round it.
    clear:[{x:FOOT.x,z:FOOT.z,r:.12}],
    spots:[
      {id:'flag',x:hang.x+axis[0]*.6,y:y+1.8,z:hang.z+axis[1]*.6,r:.7,from:RAISED,until:FELL,name:'The flag',kind:'photographed',
        line:swung('The rod along the top would not pull out all the way, so the cloth kept its folds.'),
        source:'The crew at 110:10:16 to 110:10:33, technical air-to-ground transcript, printed page 390. Photographs AS11-40-5874, 5875, 5905 and 5886'},
      {id:'flag-light',x:hang.x+axis[0]*.3,y:y+1.98,z:hang.z+axis[1]*.3,r:.35,from:RAISED,until:FELL,name:'Sunlight through nylon',kind:'photographed',
        line:'The cloth is so thin that the Sun shines through it, but less where the stars are sewn on.',source:'Photograph AS11-40-5886, taken from the shaded side'},
      {id:'flag-pole',x:FOOT.x,y:y+.35,z:FOOT.z,r:.3,from:RAISED,until:FELL,name:'The pole',kind:'measured',
        line:swung('It went only a hand deep into the ground, which is hard below the first few centimetres of dust.'),source:'NASA report CR-188251, Where No Flag Has Gone Before: https://ntrs.nasa.gov/citations/19940008327'}
    ],
    time(t){
      const now=t>=RAISED&&t<FELL
      if(light.distanceTo(sun.direction)>3.5e-4){light.copy(sun.direction);stale=true;lay()}
      if(now===there&&root.visible===now)return
      root.visible=thin.mesh.visible=there=now;stop();pose();sun.touch()
    },
    update(dt,{here}){
      if(!there)return
      const step=Math.min(dt,.1)
      touched(step,here)
      if(here&&last&&step>0&&!reduced?.())brush(here.x,here.z,(here.x-last[0])/step,(here.z-last[1])/step,step)
      last=here?[here.x,here.z]:null
      if(!still()){
        if(reduced?.())stop();else swinging.step(step,least)
        pose()
      }
      if(stale){shade.draw();stale=false}
    },
    dispose(){standing.remove(root);root.traverse(o=>o.geometry?.dispose());thin.dispose();map.dispose();normalMap.dispose();tiny.dispose();shade.dispose()}
  }
}
