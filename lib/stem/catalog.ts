export const grades = [9,10,11,12];
export const subjects = [
 {slug:"mathematics",name:"Mathematics",topics:["Algebra","Geometry","Trigonometry","Statistics","Calculus"]},
 {slug:"physics",name:"Physics",topics:["Motion","Energy","Electricity","Optics","Modern physics"]},
 {slug:"chemistry",name:"Chemistry",topics:["Matter","Atomic structure","Chemical equations","Organic chemistry"]},
 {slug:"biology",name:"Biology",topics:["Cells","Life processes","Genetics","Ecology"]},
 {slug:"computer-science",name:"Computer Science",topics:["Algorithms","Programming","Data structures","Networks"]},
];
export type Resource = {title:string; publisher:string; url:string; kind:string; grades:number[]; subjects:string[]; note:string};
export const sources:Resource[] = [
 {title:"NCERT official portal",publisher:"NCERT",url:"https://ncert.nic.in/",kind:"Textbooks",grades,subjects:subjects.map(s=>s.slug),note:"Navigate to Textbooks on the publisher website. NCERT textbook deep links and republication require permission."},
 {title:"ePathshala",publisher:"NCERT",url:"https://epathshala.nic.in/",kind:"Textbooks",grades,subjects:subjects.map(s=>s.slug),note:"Official digital books and supplementary learning."},
 {title:"CBSE Class X sample papers 2026–27",publisher:"CBSE",url:"https://cbseacademic.nic.in/sqp_classx_2026-27.html",kind:"Sample papers",grades:[10],subjects:subjects.map(s=>s.slug),note:"Official sample papers and marking schemes; check your subject."},
 {title:"CBSE Class XII sample papers 2025–26",publisher:"CBSE",url:"https://cbseacademic.nic.in/SQP_CLASSXII_2025-26.html",kind:"Sample papers",grades:[12],subjects:subjects.map(s=>s.slug),note:"Previous academic year official sample papers and marking schemes."},
 {title:"CBSE academic resources",publisher:"CBSE",url:"https://cbseacademic.nic.in/",kind:"Sample papers",grades,subjects:subjects.map(s=>s.slug),note:"Syllabus, sample papers and academic circulars."},
 {title:"ICSE and ISC resources",publisher:"CISCE",url:"https://cisce.org/",kind:"Sample papers",grades,subjects:subjects.map(s=>s.slug),note:"Official board syllabuses and specimen papers."},
 {title:"DIKSHA",publisher:"Ministry of Education",url:"https://diksha.gov.in/",kind:"Lessons",grades,subjects:subjects.map(s=>s.slug),note:"Search official resources by board, class and subject."},
 {title:"PhET interactive simulations",publisher:"University of Colorado Boulder",url:"https://phet.colorado.edu/en/simulations/filter",kind:"Experiments",grades,subjects:["physics","chemistry","mathematics","biology"],note:"Free interactive simulations; view on publisher site."},
 {title:"Online Labs for Schools",publisher:"OLabs",url:"https://www.olabs.edu.in/",kind:"Experiments",grades,subjects:["physics","chemistry","biology","mathematics"],note:"School laboratory experiments."},
 {title:"OpenStax science and mathematics",publisher:"Rice University",url:"https://openstax.org/subjects",kind:"Textbooks",grades:[11,12],subjects:["physics","chemistry","biology","mathematics"],note:"Open textbooks, supplementary rather than board-specific."},
 {title:"Khan Academy",publisher:"Khan Academy",url:"https://www.khanacademy.org/",kind:"Practice",grades,subjects:subjects.map(s=>s.slug),note:"Free lessons and practice on publisher platform."},
 {title:"Python tutorial",publisher:"Python Software Foundation",url:"https://docs.python.org/3/tutorial/",kind:"Lessons",grades:[9,10,11,12],subjects:["computer-science"],note:"Official programming reference."},
];
