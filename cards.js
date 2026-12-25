// 模拟练习题；sourceTitle/sourceUrl 是技术参考，不是企业面经出处。
(() => {
  const sources = {
    ik: ['Modern Robotics · Numerical IK', 'https://modernrobotics.northwestern.edu/nu-gm-book-resource/6-2-numerical-inverse-kinematics-part-1-of-2/'],
    rigid: ['Modern Robotics · Homogeneous Transformations', 'https://modernrobotics.northwestern.edu/nu-gm-book-resource/3-3-1-homogeneous-transformation-matrices/'],
    grasp: ['Modern Robotics · Force Closure', 'https://modernrobotics.northwestern.edu/nu-gm-book-resource/12-2-3-force-closure/'],
    force: ['Modern Robotics · Hybrid Motion–Force Control', 'https://modernrobotics.northwestern.edu/nu-gm-book-resource/11-6-hybrid-motion-force-control/'],
    tele: ['DexPilot · 论文', 'https://arxiv.org/abs/1910.03135'],
    umi: ['Universal Manipulation Interface · 论文', 'https://arxiv.org/abs/2402.10329'],
    ros: ['ROS 2 Jazzy · QoS', 'https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html'],
    tf: ['ROS 2 Jazzy · tf2 与时间', 'https://docs.ros.org/en/jazzy/Tutorials/Intermediate/Tf2/Learning-About-Tf2-And-Time-Cpp.html'],
    sim: ['MuJoCo · Computation', 'https://mujoco.readthedocs.io/en/stable/computation/index.html'],
    random: ['Dynamics Randomization · 论文', 'https://arxiv.org/abs/1710.06537'],
    act: ['ALOHA / ACT · 论文', 'https://arxiv.org/abs/2304.13705'],
    diffusion: ['Diffusion Policy · 论文', 'https://arxiv.org/abs/2303.04137'],
    cql: ['Conservative Q-Learning · 论文', 'https://arxiv.org/abs/2006.04779'],
    dagger: ['DAgger · AISTATS', 'https://proceedings.mlr.press/v15/ross11a.html'],
    vla: ['OpenVLA · 论文', 'https://arxiv.org/abs/2406.09246'],
    mpc: ['OSQP · MPC 示例', 'https://osqp.org/docs/examples/mpc.html'],
    calib: ['OpenCV · Camera Calibration and 3D Reconstruction', 'https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html'],
    moveit: ['MoveIt 2 · Motion Planning', 'https://moveit.picknik.ai/main/doc/concepts/motion_planning.html']
  };
  const rows = [
    ['retarget-01','灵巧操作与遥操作','人手和机器手自由度不匹配，重定向怎么做？','不要直接复制关节角。先统一坐标和尺度，再在任务空间对齐指尖位置、指间向量或接触意图；用关节限位、自碰撞和时间平滑约束可行性。区分手势几何误差与实际抓取成功率。','拇指对捏很准，但包络抓容易掉，你会怎么改目标？','tele'],
    ['retarget-02','灵巧操作与遥操作','为什么离线指尖误差下降，真机抓取率反而下降？','离线几何指标不衡量接触时序、力闭合、滑移和闭环延迟。固定物体与初始姿态，记录首次接触、接触后回撤及保持阶段；分别消融约束、滤波、力反馈，按失败类型而非单个均值归因。','怎样用重复实验区分摩擦变化和接触位置误差？','grasp'],
    ['retarget-03','灵巧操作与遥操作','遥操作跟手差：滤波、延迟、丢包如何分开测？','对采集、重定向、网络和驱动分别打时间戳，检查时钟基准。对时间对齐后的信号比较抖动、相位滞后和掉帧；报告端到端 P50/P95。滤波换稳定性会引入相位延迟，丢包需从队列和失联策略排查。','如何测量视觉采集到机械运动的实际延迟？','umi'],
    ['retarget-04','灵巧操作与遥操作','灵巧抓取里，力闭合和摩擦锥分别表示什么？','摩擦锥约束单接触能提供的力方向；力闭合问所有接触允许的扳手组合能否抵抗任意方向的外扰（与有限力幅值下的抗扰裕度不同）。还要检查机器人能否实现相应关节力矩。','改用有限扭矩和更低摩擦系数后，如何比较两种抓取？','grasp'],
    ['control-01','运动规划与控制','数值 IK 在奇异点附近为何需要阻尼？','雅可比的小奇异值会把任务空间误差放大成关节大步长。可用阻尼最小二乘，求 min ||JΔq−e||²+λ²||Δq||²，并检查步长、速度、关节限位及残差。阻尼用跟踪精度换数值稳定，不保证全局可达。','怎样根据最小奇异值调阻尼，又避免参数突跳？','ik'],
    ['control-02','运动规划与控制','阻抗控制、导纳控制和位置控制如何选择？','阻抗建立运动偏差到作用力的虚拟动力学；导纳常用测得的外力生成运动参考，由内层位置或速度环执行。选型看可用接口、力传感器与带宽；用接触刚度、延迟和饱和检验稳定性，而非只调静态增益。','刚性环境下如何做低速、低能量的安全参数验证？','force'],
    ['control-03','运动规划与控制','用 MPC 做机械臂跟踪时，关键设计项有哪些？','明确状态、动作和模型，代价包含跟踪误差、输入幅度与变化率，加入位置、速度、力矩等约束。每周期只执行首个控制量并重求解；用日志检查不可行次数、求解时间尾部，定义经验证的安全降级。','模型误差和求解超时怎样分别定位？','mpc'],
    ['control-04','运动规划与控制','路径能无碰撞到达，为什么仍可能无法执行？','几何路径只描述构型序列；执行还要为路径分配时间，检查关节速度、加速度、力矩、控制频率及跟踪误差。路径插值后需重新碰撞检查，尤其注意窄通道与离散采样。','规划成功但中途保护停机，先记录哪些信号？','moveit'],
    ['control-05','运动规划与控制','末端沿桌面擦拭，如何同时约束运动和力？','在任务坐标系把法向与切向分开：法向控制接触力，切向跟踪轨迹；考虑法向估计、摩擦和机器人动力学耦合。加入接触建立、丢失与退出条件，分别评估法向峰值和切向跟踪误差。','台面法向不确定，应怎样做低风险验证？','force'],
    ['learn-01','模仿学习与 VLA','行为克隆为何在闭环发生误差累积？','训练多在专家访问状态，运行产生偏差后会进入数据稀疏区域，后续动作进一步偏离。验证要按 episode/场景划分并做闭环回放；可引入专家对策略访问状态的纠正、恢复示范或受控扰动。','同一轨迹不能同时出现在训练和验证的什么环节？','dagger'],
    ['learn-02','模仿学习与 VLA','ACT 的动作分块给闭环控制带来什么好处与风险？','预测一段未来动作有助于建模时间相关性。可在每个控制时刻融合此前对该时刻的多次预测来增加平滑性。一次开环执行过长可能降低对外界变化的响应；应区分预测长度、执行长度与重推理频率。','任务遇到移动物体，如何比较短执行与长执行？','act'],
    ['learn-03','模仿学习与 VLA','Diffusion Policy 相比一个 MSE 回归头有什么取舍？','条件扩散能表达同一观测下多种合理动作轨迹，避免简单均值落在不合理的动作之间；代价是迭代采样、推理延迟和系统复杂度。基于滚动窗口执行并报告延迟与闭环成功率，而非只比较离线损失。','若只能用一半采样步数，如何验证策略还可靠？','diffusion'],
    ['learn-04','模仿学习与 VLA','VLA 从原有机器人迁移到新机械臂，先排雷什么？','先对齐输入视角、任务指令、动作定义、坐标系、频率、量纲、归一化和夹爪语义，验证示范回放能正确执行。然后用少量本机示范微调，以物体/场景未见划分测试，并与简单基线比较。','如何分辨失败来自语言条件、视觉还是动作接口？','vla'],
    ['learn-05','模仿学习与 VLA','如何设计遥操作示范数据集的验收标准？','逐条核对相机与动作时间对齐、坐标与控制频率、有效帧、轨迹终止标志和可复现回放。分物体、操作者与场景统计覆盖率，保留失败/恢复标签；不要在相同 episode 内随机切帧做测试集。','动作-视频对齐差一个控制周期，如何发现？','umi'],
    ['rl-01','强化学习与仿真','离线 RL 为什么会对数据外动作高估？','价值自举可能评估数据没有覆盖的动作，策略选择又偏向估计值偏高的动作，形成误差放大。保守方法抑制数据外动作的价值倾向；需与行为克隆基线比较，并评估覆盖率与闭环表现。','为什么离线训练回报升高不等于真机更强？','cql'],
    ['rl-02','强化学习与仿真','Sim-to-real 的域随机化该随机什么？','从真机识别和故障日志出发，优先覆盖任务敏感的惯量、摩擦、执行器响应、时延和观测噪声。参数范围基于测量，必要时保留参数相关性；分别报告标称仿真、扰动仿真和真机结果。','如何通过消融识别是时延还是摩擦导致失败？','random'],
    ['rl-03','强化学习与仿真','MuJoCo 中接触抖动，怎么判断问题在仿真还是控制器？','先固定控制输出或简化为被动接触，对比时间步、求解器、碰撞几何、摩擦和约束设置；再恢复控制器，检查力矩饱和、离散控制周期与动作保持。记录穿透、接触力峰值和能量趋势。','为什么只增加阻尼可能掩盖问题而不是修正模型？','sim'],
    ['sys-01','标定与机器人系统','手眼标定的 AX=XB 中 A、B、X 是什么？','以眼在手上为例，一般用多姿态的相对运动：A 为末端相对运动，B 为相机相对运动，X 为固定手眼变换；具体方向取决于定义，必须在公式前明确坐标约定。选取有足够旋转变化的姿态，用独立工作空间验证。','重投影误差小，但末端抓取有固定偏差，如何分解？','calib'],
    ['sys-02','标定与机器人系统','怎样排查坐标轴翻转、单位错或取了逆变换？','先约定 T_AB 把 B 系坐标变到 A 系。画出坐标树并用已知点检查同一链路，核对乘法顺序、左右手系、米/毫米以及四元数排列。旋转矩阵正交且行列式约为 +1 是必要的自检，不证明方向对。','为什么姿态对的时候，平移仍可能方向相反？','rigid'],
    ['sys-03','标定与机器人系统','ROS 2 相机话题存在但订阅端没数据，怎么查？','检查发布/订阅类型和实际 QoS。Best Effort 发布者不能满足 Reliable 订阅者；检查 durability、节点命名空间和域。通信恢复后再看队列、时间戳、回调耗时和丢帧，不只看平均频率。','高频感知和关键控制事件为什么往往不采用完全相同的 QoS？','ros'],
    ['sys-04','标定与机器人系统','tf2 中为什么用最新变换可能让抓取点偏移？','传感器观测对应采样时间；机器人在运动时，最新位姿与历史观测组合会引入时空错位。按消息时间查询变换并处理等待、缓存不足与外推失败，分辨时钟不同步和变换发布迟滞。','怎样验证是延迟不是手眼外参造成偏差？','tf']
  ];
  window.FLASHCARDS = rows.map(([id, topic, question, answer, followup, source]) => {
    const [sourceTitle, sourceUrl] = sources[source];
    return {id, topic, question, answer, followup, sourceTitle, sourceUrl};
  });
})();
