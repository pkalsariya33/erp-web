// Patterns are shared by HTML inputs (Unicode sets mode) and the auth API.
export const mobilePattern = /^(?:\+91)?(?!([0-9])\1{9}$)[6-9][0-9]{9}$/;
export const emailPattern =
    /^(?=.{1,64}@)(?=.{1,254}$)(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+\-]@(?:[A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
