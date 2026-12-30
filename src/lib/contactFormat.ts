// Patterns are shared by HTML inputs (Unicode sets mode) and the auth API.
export const mobilePattern = /^(?:\+91)?(?!([0-9])\1{9}$)[6-9][0-9]{9}$/;
export function validEmail(value: string) {
    return (
        emailPattern.test(value) &&
        !/(?:@|\.)(?:example\.(?:com|net|org)|invalid|test|localhost|example)$/i.test(value)
    );
}

export function validLogin(value: string) {
    return (
        validEmail(value) || mobilePattern.test(value) || /^[a-z][a-z0-9._-]{2,63}$/i.test(value)
    );
}
export const emailPattern =
    /^(?=.{1,64}@)(?=.{1,254}$)(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+\-]@(?:[A-Za-z0-9](?:[A-Za-z0-9\-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
