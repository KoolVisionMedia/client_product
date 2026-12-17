// N8AO imports `Pass` from the "postprocessing" package only to define a second class
// (N8AOPostPass) that the explorer never uses. This stand-in satisfies that import, so the
// 600 KB package is not downloaded for nothing. The explorer uses N8AOPass, which extends
// three.js's own Pass.
export class Pass {}
