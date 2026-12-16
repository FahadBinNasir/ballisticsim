"""Independent analytic and RK4 checks for the cricket trajectory simulator."""
from math import cos, pi, sin, sqrt

G = 9.80665


def deriv(s, drag):
    x, y, vx, vy = s
    ax, ay = drag(vx, vy) if drag else (0.0, -G)
    return (vx, vy, ax, ay)


def rk4_step(s, h, drag=None):
    def add(a, b, f):
        return tuple(x + f * y for x, y in zip(a, b))
    k1 = deriv(s, drag)
    k2 = deriv(add(s, k1, h / 2), drag)
    k3 = deriv(add(s, k2, h / 2), drag)
    k4 = deriv(add(s, k3, h), drag)
    return tuple(x + h * (a + 2*b + 2*c + d) / 6
                 for x, a, b, c, d in zip(s, k1, k2, k3, k4))


def trajectory(speed, angle, height, dt, drag=None):
    a = angle * pi / 180
    s = (0.0, height, speed*cos(a), speed*sin(a))
    t = 0.0
    while True:
        nxt = rk4_step(s, dt, drag)
        t += dt
        if nxt[1] <= 0:
            f = s[1] / (s[1] - nxt[1])
            return (t-dt + dt*f, s[0] + f*(nxt[0]-s[0]))
        s = nxt


def main():
    v, angle, h, dt = 31.0, 35.0, 1.5, 0.005
    a = angle*pi/180
    vy, vx = v*sin(a), v*cos(a)
    airtime = (vy + sqrt(vy*vy + 2*G*h)) / G
    analytic = (airtime, vx*airtime)
    numeric = trajectory(v, angle, h, dt)
    print(f"vacuum analytic: time={analytic[0]:.8f}s range={analytic[1]:.8f}m")
    print(f"vacuum RK4:      time={numeric[0]:.8f}s range={numeric[1]:.8f}m")
    assert abs(analytic[0]-numeric[0]) < 1e-5
    assert abs(analytic[1]-numeric[1]) < 1e-4
    mass, diameter, cd, wind = 0.156, 0.072, 0.45, 0.0
    rho = 1.225
    k = 0.5*rho*cd*pi*(diameter/2)**2/mass
    def drag(vx, vy):
        rx = vx-wind
        factor = k*sqrt(rx*rx + vy*vy)
        return (-factor*rx, -G-factor*vy)
    t, x = trajectory(31, 35, 1.5, 0.001, drag)
    print(f"drag RK4 reference: time={t:.8f}s range={x:.8f}m")


if __name__ == '__main__':
    main()
