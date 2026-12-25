function compare(a,b,out){let i=0,j=0;while(i<a.length&&a[i]===b[i])i++;while(j<a.length-i&&j<b.length-i&&a[a.length-j-1]===b[b.length-j-1])j++;out('',a.slice(0,i).join(''));let x=a.slice(i,a.length-j),y=b.slice(i,b.length-j),n=x.length,m=y.length;
if(!n||!m||n*m>6000000){out('del',x.join(''));out('ins',y.join(''))}else{let w=m+1,d=new Uint32Array((n+1)*w);for(let u=n-1;u>=0;u--)for(let v=m-1;v>=0;v--){let k=u*w+v;d[k]=x[u]==y[v]?1+d[k+w+1]:Math.max(d[k+w],d[k+1])}
let u=0,v=0;while(u<n||v<m){let k=u*w+v;if(u<n&&v<m&&x[u]===y[v]){out('',x[u++]);v++}else if(u<n&&(v==m||d[k+w]>=d[k+1]))out('del',x[u++]);else out('ins',y[v++])}}
out('',a.slice(a.length-j).join(''))}
