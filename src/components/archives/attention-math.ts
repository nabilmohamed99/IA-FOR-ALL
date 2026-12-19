export type AttentionExample = {
  token:number[];
  position:number[];
  input:number[][];
  query:number[][];
  key:number[][];
  value:number[][];
  output:number[][];
};

export const transpose = (m:number[][]) => m[0].map((_, j) => m.map((row) => row[j]));
export const product = (a:number[], b:number[]) => a.reduce((sum,x,i)=>sum+x*b[i],0);
export function multiply(a:number[][], b:number[][]) {
  const columns=transpose(b);
  return a.map((row)=>columns.map((column)=>product(row,column)));
}
export function softmax(scores:number[]) {
  const max=Math.max(...scores);
  const weights=scores.map((score)=>Math.exp(score-max));
  const sum=weights.reduce((total,weight)=>total+weight,0);
  return weights.map((weight)=>weight/sum);
}
export function worked(example:AttentionExample) {
  const query=multiply(example.input,example.query);
  const key=multiply(example.input,example.key);
  const value=multiply(example.input,example.value);
  const scores=multiply(query,transpose(key));
  const scaled=scores.map((row)=>row.map((score)=>score/Math.sqrt(key[0].length)));
  const weights=scaled.map((row,i)=>softmax(row.map((score,j)=>j>i?-Infinity:score)));
  const blend=multiply(weights,value);
  const output=multiply(blend,example.output);
  const residual=output.map((row,i)=>row.map((v,j)=>v+example.input[i][j]));
  return {query,key,value,scores,scaled,weights,blend,output,residual};
}

