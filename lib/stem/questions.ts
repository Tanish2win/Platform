export type Question={prompt:string;options:string[];answer:number;explanation:string};
const q=(prompt:string,options:string[],answer:number,explanation:string):Question=>({prompt,options,answer,explanation});
export const bank:Record<number,Question[]>={
9:[
q("A cyclist travels 120 m in 20 s at constant speed. What is the speed?",["4 m/s","6 m/s","12 m/s","24 m/s"],1,"Speed = distance / time = 120/20 = 6 m/s."),
q("Which structure controls most activities in a eukaryotic cell?",["Cell wall","Vacuole","Nucleus","Ribosome"],2,"The nucleus contains genetic information controlling cellular processes."),
q("Which method separates insoluble sand from water?",["Filtration","Evaporation","Chromatography","Sublimation"],0,"Filtration traps insoluble particles while the liquid passes through."),
q("What is the value of (x+3)(x−3)?",["x²+9","x²−6x+9","x²−9","x²+6x+9"],2,"Difference of squares: (a+b)(a−b)=a²−b²."),
q("A loop repeats an instruction five times. How many executions occur?",["4","5","6","10"],1,"Five iterations execute the instruction five times.")],
10:[
q("A 6 Ω resistor carries 2 A. Find the voltage.",["3 V","8 V","12 V","18 V"],2,"Ohm’s law V=IR=2×6=12 V."),
q("A solution has pH 3. It is:",["Acidic","Neutral","Basic","Always pure water"],0,"A pH below 7 is acidic under ordinary conditions."),
q("In a monohybrid cross Aa × Aa, the probability of aa is:",["0","1/4","1/2","3/4"],1,"The possible genotypes are AA, Aa, Aa, aa."),
q("What is sin 30°?",["0","1/2","√3/2","1"],1,"In a 30-60-90 triangle the opposite side is half the hypotenuse."),
q("Which structure stores ordered elements accessible by index?",["Array","Function","Condition","Comment"],0,"An array stores elements in indexed positions.")],
11:[
q("A 2 kg object accelerates at 3 m/s². The net force is:",["1 N","5 N","6 N","9 N"],2,"Newton’s second law F=ma=6 N."),
q("One mole contains approximately how many particles?",["6.02×10²³","3.0×10⁸","9.8","1.6×10⁻¹⁹"],0,"Avogadro’s constant is about 6.022×10²³ mol⁻¹."),
q("Which organelle produces most ATP in aerobic cells?",["Golgi apparatus","Mitochondrion","Lysosome","Nucleus"],1,"Mitochondria carry out oxidative phosphorylation."),
q("Find the derivative of x³.",["x²","3x","3x²","x⁴/4"],2,"The power rule gives d(x³)/dx = 3x²."),
q("What does Python len([2,4,6]) return?",["2","3","6","12"],1,"len gives the number of elements, not their sum.")],
12:[
q("Two identical capacitors C connected in parallel have equivalent capacitance:",["C/2","C","2C","4C"],2,"Parallel capacitances add, so C+C=2C."),
q("Which functional group defines an aldehyde?",["−OH","−CHO","−COOH","−NH₂"],1,"Aldehydes contain the terminal −CHO group."),
q("DNA replication is described as semi-conservative because:",["Both strands are new","Each daughter molecule has one old and one new strand","DNA is destroyed","Only RNA is copied"],1,"Each original DNA strand serves as a template."),
q("Find the indefinite integral of 2x.",["2","x²+C","2x²+C","ln x+C"],1,"Differentiate x²+C to obtain 2x."),
q("Which SQL clause filters rows by condition?",["ORDER BY","GROUP BY","WHERE","SELECT DISTINCT"],2,"WHERE filters rows before grouping or ordering.")]
};
