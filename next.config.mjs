const preview=process.env.DEMO_EXPORT==='1';
export default {output:preview?'export':'standalone',images:{unoptimized:true},env:{NEXT_PUBLIC_PREVIEW_MODE:preview?'1':'0'}};
