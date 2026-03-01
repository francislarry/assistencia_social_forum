CREATE TABLE `notas_mes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`titulo` varchar(256),
	`texto` text NOT NULL,
	`autor` varchar(256),
	`criadoEm` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notas_mes_id` PRIMARY KEY(`id`)
);
