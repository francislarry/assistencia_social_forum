CREATE TABLE `importacao_diff` (
	`id` int AUTO_INCREMENT NOT NULL,
	`historicoId` int NOT NULL,
	`processoAtual` varchar(128) NOT NULL,
	`nomeServico` varchar(512),
	`osc` varchar(512),
	`tipoAlteracao` varchar(16) NOT NULL,
	`camposAlterados` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `importacao_diff_id` PRIMARY KEY(`id`)
);
